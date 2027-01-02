/* ACHORADO — js/engine/animales3d.js → ACH.animales3d: PERROS, GATOS Y AVES DE VERDAD (juego/MOVIMIENTO.md «Los animales»)
   Antes eran bolas con cuatro palitos. Aquí el cuerpo se esculpe con el mismo método que la gente (gente3d.sculpt: un campo de distancias →
   una sola piel, pelo por píxel en agreste.js) y lleva esqueleto: lomo que se dobla, cuello, hocico que se abre, patas delanteras de dos tramos
   y traseras de tres (muslo, pierna, corvejón). Las patas se resuelven desde la pisada hacia arriba (el pie no patina): paso de cuatro tiempos,
   trote en diagonal y galope según lo rápido que va. Parados: se sientan, se echan, husmean, se rascan, jadean, mueven la cola.
   Solo para el dibujo realista; la vista clásica sigue con las mallas de humanos3d.js.
   API: quad(e, s, o, G, dt, zg) → pose · ave(b, s, tipo, G, dt, zg, E) → pose · coat(nombre|color) · warm() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, TAU = Math.PI * 2;
  function GT() { return ACH.gente3d; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rnd(n, s) { var x = Math.sin(n * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); }
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function mulc(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }

  /* ================= ESPECIES: las articulaciones (px de mundo, x adelante, y a su derecha, z arriba) y el campo que las viste ================= */
  function perro(o) {
    var G = o.leg, W = o.bulk, L = o.len, z0 = 2.9 * (G - 1);   // patas más largas o más cortas suben todo el tronco
    var J = { sp: [-0.5 * L, 0, 7.3 + z0], nk: [3.9 * L, 0, 8.2 + z0], hd: [5.9 * L, 0, 10.9 + z0], jw: [7.0 * L, 0, 10.45 + z0], ta: [-5.2 * L, 0, 8.3 + z0], tb: [-6.6 * L, 0, 9.0 + z0],
      fs: [3.5 * L, 1.25 * W, 6.9 + z0], fe: [2.7 * L, 1.35 * W, 4.5 * G], fp: [3.0 * L, 1.25 * W, 0.5], hh: [-4.0 * L, 1.15 * W, 7.3 + z0], hk: [-2.9 * L, 1.45 * W, 4.7 * G], ho: [-5.0 * L, 1.25 * W, 2.5 * G], hp: [-4.5 * L, 1.25 * W, 0.45] };
    var F = GT().f, mn = F.mn, cap = F.cap, ell = F.ell, h = J.hd, sn = o.snout, up = o.ear;
    function body(x, y, z) {
      var a = Math.abs(y), d = ell(x, y, z, 2.5 * L, 0, 6.9 + z0, 3.0 * L, 1.72 * W, 2.35 * W);
      d = mn(d, ell(x, y, z, -1.0 * L, 0, 7.35 + z0, 3.3 * L, 1.32 * W, 1.52 * W), 1.5); d = mn(d, ell(x, y, z, -3.7 * L, 0, 7.45 + z0, 1.95 * L, 1.42 * W, 1.65 * W), 1.2);
      d = mn(d, cap(x, y, z, 3.2 * L, 0, 8.1 + z0, h[0] + 0.3, 0, h[2] + 0.1, 1.55 * W, 1.0), 1.3);
      d = mn(d, ell(x, a, z, J.fs[0] - 0.1, J.fs[1] - 0.15, J.fs[2] - 0.3, 1.05, 0.62, 1.7), 0.7);                                                                  // paleta
      d = mn(d, cap(x, a, z, J.fs[0], J.fs[1], J.fs[2] - 0.8, J.fe[0], J.fe[1], J.fe[2], 0.85, 0.62), 0.55);
      var w = [J.fp[0] - 0.05, 1.45 * G]; d = mn(d, cap(x, a, z, J.fe[0], J.fe[1], J.fe[2], w[0], J.fp[1], w[1], 0.60, 0.37), 0.35); d = mn(d, cap(x, a, z, w[0], J.fp[1], w[1], J.fp[0] + 0.15, J.fp[1], 0.55, 0.38, 0.36), 0.2);
      d = mn(d, ell(x, a, z, J.fp[0] + 0.50, J.fp[1], 0.40, 0.72, 0.48, 0.40), 0.25);
      d = mn(d, cap(x, a, z, J.hh[0], J.hh[1] - 0.1, J.hh[2] - 0.5, J.hk[0], J.hk[1], J.hk[2], 1.38, 0.80), 0.9);                                                     // muslo
      d = mn(d, cap(x, a, z, J.hk[0], J.hk[1], J.hk[2], J.ho[0] + 0.1, J.ho[1], J.ho[2], 0.76, 0.34), 0.5); d = mn(d, cap(x, a, z, J.ho[0], J.ho[1], J.ho[2], J.hp[0], J.hp[1], 0.62, 0.40, 0.34), 0.2);
      d = mn(d, ell(x, a, z, J.hp[0] + 0.42, J.hp[1], 0.40, 0.74, 0.46, 0.40), 0.25);
      var t = cap(x, y, z, J.ta[0] + 0.4, 0, J.ta[2] - 0.1, J.tb[0], 0, J.tb[2], 0.58, 0.44); t = mn(t, cap(x, y, z, J.tb[0], 0, J.tb[2], J.tb[0] - 1.3, 0, J.tb[2] + 1.5, 0.44, 0.34), 0.5); t = mn(t, cap(x, y, z, J.tb[0] - 1.3, 0, J.tb[2] + 1.5, J.tb[0] - 1.1, 0, J.tb[2] + 3.0, 0.34, 0.15), 0.4);
      d = mn(d, t, 0.5); return d + 0.10 * (F.ns(x * 1.7, y * 1.7, z * 1.1) - 0.5);
    }
    function head(x, y, z) {
      var a = Math.abs(y), X = x - h[0], Z = z - h[2], d = ell(X, y, Z, 0.95, 0, 0.55, 1.52, 1.16, 1.12);
      d = mn(d, ell(X, a, Z, 1.25, 0.62, 0.12, 0.85, 0.55, 0.62), 0.5);                                                                                            // carrillos
      d = mn(d, cap(X, y, Z, 1.8, 0, 0.18, 2.9 + sn, 0, -0.06, 0.74, 0.50), 0.55); d = mn(d, cap(X, y, Z, 1.9, 0, 0.42, 2.8 + sn, 0, 0.26, 0.34, 0.24), 0.25);           // hocico y caña de la nariz
      d = Math.max(d, -cap(X, y, Z, 2.2, 0, -0.62, 3.6 + sn, 0, -0.68, 0.34, 0.34));                                                                                   // el cielo de la boca
      d = mn(d, ell(X, a, Z, 1.75, 0.52, 0.86, 0.50, 0.36, 0.28), 0.3); d = Math.max(d, 0.20 - Math.sqrt((X - 2.14) * (X - 2.14) + (a - 0.66) * (a - 0.66) + (Z - 0.66) * (Z - 0.66)));   // ceja y cuenca
      var e; if (up === 'alta') e = oreja(X, a, Z, 0.35, 0.72, 1.15, -0.05, 1.12, 2.75, 0.52, 0.10, 0.22); else if (up === 'media') { e = oreja(X, a, Z, 0.35, 0.80, 1.20, 0.10, 1.30, 2.15, 0.55, 0.42, 0.22); e = mn(e, oreja(X, a, Z, 0.10, 1.30, 2.15, 0.85, 1.62, 1.75, 0.42, 0.12, 0.20), 0.15); } else { e = oreja(X, a, Z, 0.25, 0.95, 1.20, 0.05, 1.42, 0.90, 0.48, 0.62, 0.22); e = mn(e, oreja(X, a, Z, 0.05, 1.42, 0.90, 0.30, 1.52, -0.75, 0.62, 0.30, 0.20), 0.2); }
      d = mn(d, e, 0.22); d = mn(d, cap(X, y, Z, -0.9, 0, -1.3, 0.3, 0, 0.1, 1.06, 0.98), 0.7); return d + 0.05 * (F.ns(x * 2.6, y * 2.6, z * 2.0) - 0.5);
    }
    // oreja: lámina que va de a hasta b, ancha wa→wb a lo largo de x, de grosor t
    function oreja(x, y, z, ax, ay, az, bx, by, bz, wa, wb, t) { var dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz, k = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L2, 0, 1), px = x - ax - dx * k, py = y - ay - dy * k, pz = z - az - dz * k, w = wa + (wb - wa) * k, n = Math.sqrt(px * px / (w * w) + (py * py + pz * pz) / (t * t)); return (n - 1) * Math.min(w, t) * 0.9; }
    function jaw(x, y, z) { var X = x - h[0], Z = z - h[2], d = cap(X, y, Z, 1.2, 0, -0.35, 2.75 + sn, 0, -0.58, 0.42, 0.28); return Math.max(d, -cap(X, y, Z, 1.6, 0, -0.22, 2.8 + sn, 0, -0.34, 0.22, 0.17)); }
    return { J: J, body: body, head: head, jaw: jaw, nose: [h[0] + 3.28 + sn, 0, h[2] + 0.24, 0.30], eye: [h[0] + 2.06, 0.66, h[2] + 0.66, 0.24], tip: h[0] + 3.5 + sn,
      bB: [-10.5 * L, -2.6 * W - 0.4, -0.15, h[0] + 1.3, 2.6 * W + 0.4, h[2] + 2.6], bH: [h[0] - 1.4, -2.2, h[2] - 1.9, h[0] + 4.1 + sn, 2.2, h[2] + 3.3], h: [0.40, 0.66], hH: [0.235, 0.42], size: 1 };
  }
  function gato() {
    var J = { sp: [-0.4, 0, 4.5], nk: [2.3, 0, 5.0], hd: [3.3, 0, 6.3], jw: [3.9, 0, 6.0], ta: [-3.3, 0, 5.1], tb: [-5.2, 0, 5.3], tc: [-6.9, 0, 6.2],
      fs: [2.1, 0.66, 4.2], fe: [1.55, 0.72, 2.6], fp: [1.8, 0.66, 0.35], hh: [-2.5, 0.64, 4.5], hk: [-1.6, 0.86, 2.9], ho: [-3.1, 0.70, 1.55], hp: [-2.75, 0.70, 0.32] };
    var F = GT().f, mn = F.mn, cap = F.cap, ell = F.ell, h = J.hd;
    function body(x, y, z) {
      var a = Math.abs(y), d = ell(x, y, z, 1.35, 0, 4.25, 1.95, 0.98, 1.25); d = mn(d, ell(x, y, z, -0.7, 0, 4.25, 2.2, 0.98, 1.16), 1.0); d = mn(d, ell(x, y, z, -2.3, 0, 4.45, 1.35, 0.92, 1.12), 0.9);
      d = mn(d, cap(x, y, z, 1.9, 0, 4.8, h[0] + 0.1, 0, h[2] - 0.1, 0.88, 0.66), 0.8); d = mn(d, cap(x, a, z, J.fs[0], J.fs[1], J.fs[2] - 0.4, J.fe[0], J.fe[1], J.fe[2], 0.50, 0.38), 0.4);
      d = mn(d, cap(x, a, z, J.fe[0], J.fe[1], J.fe[2], J.fp[0], J.fp[1], 0.5, 0.37, 0.27), 0.25); d = mn(d, ell(x, a, z, J.fp[0] + 0.25, J.fp[1], 0.28, 0.44, 0.33, 0.28), 0.2);
      d = mn(d, cap(x, a, z, J.hh[0], J.hh[1] - 0.05, J.hh[2] - 0.5, J.hk[0], J.hk[1], J.hk[2], 0.92, 0.55), 0.6); d = mn(d, cap(x, a, z, J.hk[0], J.hk[1], J.hk[2], J.ho[0], J.ho[1], J.ho[2], 0.50, 0.26), 0.35);
      d = mn(d, cap(x, a, z, J.ho[0], J.ho[1], J.ho[2], J.hp[0], J.hp[1], 0.45, 0.28, 0.25), 0.2); d = mn(d, ell(x, a, z, J.hp[0] + 0.25, J.hp[1], 0.28, 0.46, 0.31, 0.28), 0.2);
      var t = mn(cap(x, y, z, J.ta[0] + 0.3, 0, J.ta[2], J.tb[0], 0, J.tb[2], 0.38, 0.33), cap(x, y, z, J.tb[0], 0, J.tb[2], J.tc[0], 0, J.tc[2], 0.33, 0.30), 0.3); t = mn(t, cap(x, y, z, J.tc[0], 0, J.tc[2], J.tc[0] - 0.7, 0, J.tc[2] + 1.0, 0.30, 0.20), 0.3);
      return mn(d, t, 0.3) + 0.06 * (F.ns(x * 2.4, y * 2.4, z * 1.6) - 0.5);
    }
    function head(x, y, z) {
      var a = Math.abs(y), X = x - h[0], Z = z - h[2], d = ell(X, y, Z, 0.62, 0, 0.42, 1.02, 0.98, 0.90); d = mn(d, ell(X, a, Z, 1.38, 0.24, 0.10, 0.40, 0.32, 0.28), 0.22); d = mn(d, ell(X, a, Z, 0.85, 0.52, 0.10, 0.60, 0.42, 0.45), 0.3);
      d = mn(d, cap(X, y, Z, 1.25, 0, 0.55, 1.62, 0, 0.32, 0.22, 0.15), 0.2); d = Math.max(d, 0.20 - Math.sqrt((X - 1.50) * (X - 1.50) + (a - 0.45) * (a - 0.45) + (Z - 0.60) * (Z - 0.60)));
      var k = clamp((Z - 0.95) / 1.05, 0, 1), w = 0.52 * (1 - k) + 0.05, n = Math.sqrt(Math.pow((X - 0.50 + 0.1 * k) / 0.20, 2) + Math.pow((a - 0.55 - 0.18 * k) / w, 2)), e = Math.max((n - 1) * 0.17, Z - 2.0, 0.6 - Z); d = mn(d, e, 0.14);
      d = mn(d, cap(X, y, Z, -0.7, 0, -0.9, 0.1, 0, 0, 0.66, 0.66), 0.5); return d;
    }
    return { J: J, body: body, head: head, jaw: null, nose: [h[0] + 1.74, 0, h[2] + 0.28, 0.11], eye: [h[0] + 1.42, 0.43, h[2] + 0.58, 0.22], tip: h[0] + 1.8, cat: true,
      bB: [-8.2, -1.7, -0.1, h[0] + 0.8, 1.7, 7.9], bH: [h[0] - 1.0, -1.4, h[2] - 1.3, h[0] + 2.0, 1.4, h[2] + 2.2], h: [0.25, 0.42], hH: [0.15, 0.28], size: 0.62 };
  }

  /* ---------------- huesos: a cuál sigue cada punto de la piel (dos, mezclados cerca de la articulación) ---------------- */
  var NEXT = [[1, 4, 10, 13], [0, 2, 6, 8], [1, 3], [2], [0, 5], [4], [1, 7], [6], [1, 9], [8], [0, 11], [10, 12], [11], [0, 14], [13, 15], [14]];
  function bones(S) {
    var J = S.J, k = S.size, m = function (p) { return [p[0], -p[1], p[2]]; }, B = [
      [[J.hh[0] - 0.6 * k, 0, J.hh[2]], J.sp, 1.7 * k], [J.sp, [J.fs[0], 0, J.sp[2]], 2.0 * k], [J.nk, J.hd, 1.2 * k], [J.hd, [S.tip, 0, J.hd[2]], 1.3 * k], [J.ta, J.tb, 0.4 * k], [J.tb, J.tc || J.tb, 0.3 * k],
      [J.fs, J.fe, 0.8 * k], [J.fe, J.fp, 0.5 * k], 0, 0, [J.hh, J.hk, 1.2 * k], [J.hk, J.ho, 0.5 * k], [J.ho, J.hp, 0.4 * k], 0, 0, 0];
    [[8, 6], [9, 7], [13, 10], [14, 11], [15, 12]].forEach(function (q) { B[q[0]] = [m(B[q[1]][0]), m(B[q[1]][1]), B[q[1]][2]]; }); return B;
  }
  function sd(p, b) { var a = b[0], c = b[1], dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], L = dx * dx + dy * dy + dz * dz || 1e-6, t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / L, 0, 1); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t, p[2] - a[2] - dz * t) - b[2]; }
  function skin(S, B, p) {
    var best = 0, d1 = 1e9, i, d, b2 = 0, d2 = 1e9; for (i = 0; i < 16; i++) { if (i === 5 && !S.J.tc) continue; if (i > 5 && (i < 8 || (i > 9 && i < 13)) !== (p[1] >= 0)) continue; d = sd(p, B[i]); if (d < d1) { d1 = d; best = i; } }
    NEXT[best].forEach(function (n) { if (n === 5 && !S.J.tc) return; d = sd(p, B[n]); if (d < d2) { d2 = d; b2 = n; } });
    return [best, b2, 0.5 * (1 - ss(0, 1.5 * S.size, d2 - d1))];
  }

  /* ---------------- pelajes: color según dónde está el punto (en el cuerpo de pie) ---------------- */
  var N = function (x, y, z) { return GT().f.ns(x, y, z); };
  function pelaje(c, S) {   // c = { a: lomo, b: panza, m: hocico, d: oscuro, pat }
    var J = S.J, zt = J.hh[2];
    return function (p, n, part) {
      var v = (p[2] - zt + 1.4 * S.size) / (2.4 * S.size), col = mixc(c.b, c.a, ss(-0.9, 0.5, v + n[2] * 0.5 + (N(p[0], p[1], p[2]) - 0.5) * 0.7)), s = S.size;
      if (c.pat === 'manto') { col = mixc(col, c.d, ss(0.3, 0.8, v + n[2] * 0.35 + (N(p[0] * 0.8, p[1], p[2]) - 0.5) * 0.8) * (part === 'h' ? 0.35 : 0.92)); }
      if (c.pat === 'manchas') { var q = N(p[0] * 0.34 / s + 4, p[1] * 0.4 / s, p[2] * 0.3 / s + 9); col = mixc(c.b, c.a, ss(0.50, 0.55, q)); }
      if (c.pat === 'atigrado') { var st = 0.5 + 0.5 * Math.sin(p[0] * 2.9 / s + 2.5 * N(p[0] * 0.7, p[1] * 0.7, p[2] * 0.7) + p[2] * 0.5); col = mixc(col, c.d, 0.55 * ss(0.55, 0.85, st) * ss(-0.5, 0.3, v)); }
      if (part === 'h') { var X = (p[0] - J.hd[0]) / (S.tip - J.hd[0]); col = mixc(col, c.m, ss(0.45, 0.72, X)); if (p[2] > J.hd[2] + 1.0 * s && Math.abs(p[1]) > 0.7 * s) col = mixc(col, c.d, 0.6); }
      if (c.pie) col = mixc(col, c.pie, ss(1.9 * s, 1.2 * s, p[2])); return col;
    };
  }
  var PE = {
    canela: { a: [176, 128, 78], b: [216, 184, 138], m: [112, 82, 56], d: [120, 82, 48], pat: '' },
    negro: { a: [44, 40, 38], b: [62, 54, 48], m: [90, 66, 48], d: [26, 24, 24], pat: '', pie: [140, 98, 60] },
    manto: { a: [172, 120, 70], b: [204, 164, 112], m: [60, 48, 42], d: [48, 42, 38], pat: 'manto' },
    pinto: { a: [128, 82, 50], b: [222, 212, 196], m: [214, 200, 184], d: [104, 66, 42], pat: 'manchas' },
    gris: { a: [124, 118, 110], b: [170, 162, 150], m: [92, 86, 80], d: [78, 74, 70], pat: 'atigrado' },
    blanco: { a: [214, 204, 186], b: [226, 218, 204], m: [198, 184, 166], d: [190, 170, 144], pat: '' },
    viringo: { a: [74, 66, 64], b: [92, 82, 78], m: [66, 58, 56], d: [56, 50, 50], pat: '', piel: true }
  };
  var RAZA = [['canela', { leg: 1, bulk: 1, len: 1, snout: 0.1, ear: 'media' }], ['manto', { leg: 1.12, bulk: 1.12, len: 1.08, snout: 0.35, ear: 'alta' }], ['pinto', { leg: 0.86, bulk: 0.95, len: 0.92, snout: -0.15, ear: 'caida' }], ['negro', { leg: 1.05, bulk: 1.05, len: 1.0, snout: 0.15, ear: 'caida' }], ['gris', { leg: 0.94, bulk: 1, len: 0.98, snout: 0.05, ear: 'media' }]];
  function rgb(c) { if (!c) return null; if (c instanceof Array) return typeof c[0] === 'string' ? rgb(c[c.length >> 1]) : c.slice(0, 3); var h = String(c).replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function deColor(a, belly, o) { var b = rgb(belly) || mixc(a, [235, 225, 205], 0.4); return Object.assign({ a: a, b: b, m: mixc(a, b, 0.45), d: mulc(a, 0.55), pat: '' }, o || {}); }

  /* ---------------- la malla: dos niveles (cerca y medio), una vez por raza y pelaje ---------------- */
  function junta(L) { var n = 0, ni = 0, i, j; L.forEach(function (m) { n += m.n; ni += m.ni; }); var v = new Float32Array(n * 13), idx = n < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), vo = 0, io = 0; for (i = 0; i < L.length; i++) { v.set(L[i].v, vo * 13); for (j = 0; j < L[i].ni; j++) idx[io + j] = L[i].idx[j] + vo; vo += L[i].n; io += L[i].ni; } return { v: v, n: n, idx: idx, ni: ni, gen: 1, skin2: true, min: [-9, -6, 0], max: [9, 6, 12] }; }
  var COLA = [];   // el nivel de cerca se esculpe cuando el navegador está desocupado, uno por vez
  function luego(f) { COLA.push(f); if (COLA.length === 1) prox(); }
  function prox() { var go = function () { var f = COLA[0]; try { f(); } catch (e) { /* queda el nivel medio */ } COLA.shift(); if (COLA.length) prox(); }; if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 120); }
  var MESH = {}, ST = { n: 0, ms: 0, v: 0 };
  function malla(S, C, lv) {
    var g = GT(), B = bones(S), col = pelaje(C, S), L = [], s = S.size, mat = C.piel ? 1 : 3, FUR = C.piel ? 0 : 12, ey = S.eye, no = S.nose;
    L.push(g.sculpt(S.body, S.bB, S.h[lv], function (p, n) { if (p[0] > S.J.hd[0] - 0.1 && p[2] > S.J.hd[2] - 0.3 * s) return null; var b = skin(S, B, p); return [col(p, n, 'b'), mat, b[0], b[1], b[2], FUR]; }, 0.45));
    L.push(g.sculpt(S.head, S.bH, S.hH[lv], function (p, n) { var X = p[0] - S.J.hd[0], k = ss(0.1 * s, -0.9 * s, X) * 0.6, c = col(p, n, 'h'), in1 = S.cat && Math.abs(p[1]) > 0.35 && p[2] > S.J.hd[2] + 1.15 && n[0] > 0.3; if (in1) c = [196, 140, 126]; else if (!S.cat && n[2] < -0.4 && X > 2.2) c = [96, 52, 50]; return [c, in1 ? 1 : mat, 3, 2, k, in1 ? 0 : FUR]; }, 0.45));
    if (S.jaw) L.push(g.sculpt(S.jaw, [S.J.hd[0] + 0.4, -0.8, S.J.hd[2] - 1.3, S.tip + 0.2, 0.8, S.J.hd[2] + 0.3], S.hH[lv] * 0.8, function (p, n) { var up = n[2] > 0.3; return [up ? [150, 62, 62] : col(p, n, 'h'), up ? 7 : mat, 5, 5, 0, up ? 0 : FUR]; }, 0.3));
    if (S.jaw) L.push(g.sculpt(function (x, y, z) { return g.f.ell(x, y, z, S.J.hd[0] + 2.2, 0, S.J.hd[2] - 0.40, 0.95, 0.24, 0.13); }, [S.J.hd[0] + 1, -0.5, S.J.hd[2] - 0.8, S.J.hd[0] + 3.4, 0.5, S.J.hd[2]], 0.17, function () { return [[190, 84, 88], 7, 5, 5, 0, 0]; }, 0.2));
    L.push(g.sculpt(function (x, y, z) { return g.f.ell(x, y, z, no[0], 0, no[2], no[3] * 0.85, no[3] * 1.25, no[3]); }, [no[0] - no[3] * 1.6, -no[3] * 2, no[2] - no[3] * 1.6, no[0] + no[3] * 1.6, no[3] * 2, no[2] + no[3] * 1.6], no[3] * 0.45, function () { return [S.cat ? [150, 86, 80] : [24, 20, 20], 7, 3, 3, 0, 0]; }, 0.2));
    [1, -1].forEach(function (q) { var r = ey[3]; L.push(g.sculpt(function (x, y, z) { return g.f.sph ? 0 : Math.sqrt((x - ey[0]) * (x - ey[0]) + (y - q * ey[1]) * (y - q * ey[1]) + (z - ey[2]) * (z - ey[2])) - r; }, [ey[0] - r * 1.5, q * ey[1] - r * 1.5, ey[2] - r * 1.5, ey[0] + r * 1.5, q * ey[1] + r * 1.5, ey[2] + r * 1.5], r * (lv ? 0.6 : 0.36), function (p) { var dy = p[1] - q * (ey[1] + r * 0.45), dz = p[2] - ey[2], sl = S.cat ? Math.abs(dy) < r * 0.16 : dy * dy + dz * dz < r * r * 0.2; return [sl ? [8, 7, 7] : S.cat ? [158, 168, 62] : [62, 38, 20], 6, 3, 3, 0, 0]; }, 0.2)); });
    var m = junta(L); ST.v += m.n; return m;
  }
  function modelo(key, mk, C) {
    var r = MESH[key]; if (r !== undefined) return r; var t = performance.now(); r = null;
    try { var S = mk(), a = malla(S, C, 1); a.lods = [null, a, null]; a.req = { near: 1 }; luego(function () { a.lods[0] = malla(S, C, 0); }); r = { mesh: a, S: S }; ST.n++; } catch (e) { console.warn('[ACHORADO] animales3d', e); }
    ST.ms += performance.now() - t; return (MESH[key] = r);
  }

  /* ================= ESQUELETO ================= */
  // out[o] = P[p] · T(j) · Ry(−a)·Rz(b)·Rx(c) · T(−j)  (a > 0: lo de adelante sube / la pata va hacia adelante)
  function joint(M, o, p, j, sy, a, b, c) {
    var ca = Math.cos(-a), sa = Math.sin(-a), cb = Math.cos(b || 0), sb = Math.sin(b || 0), cc = Math.cos(c || 0), sc = Math.sin(c || 0), jx = j[0], jy = j[1] * sy, jz = j[2];
    var r00 = ca * cb, r01 = -ca * sb * cc + sa * sc, r02 = ca * sb * sc + sa * cc, r10 = sb, r11 = cb * cc, r12 = -cb * sc, r20 = -sa * cb, r21 = sa * sb * cc + ca * sc, r22 = -sa * sb * sc + ca * cc;
    var tx = jx - r00 * jx - r01 * jy - r02 * jz, ty = jy - r10 * jx - r11 * jy - r12 * jz, tz = jz - r20 * jx - r21 * jy - r22 * jz, O = o * 16, Q = p * 16, k;
    for (k = 0; k < 3; k++) { var x = M[Q + k], y = M[Q + 4 + k], z = M[Q + 8 + k], w = M[Q + 12 + k]; M[O + k] = x * r00 + y * r10 + z * r20; M[O + 4 + k] = x * r01 + y * r11 + z * r21; M[O + 8 + k] = x * r02 + y * r12 + z * r22; M[O + 12 + k] = x * tx + y * ty + z * tz + w; }
    M[O + 3] = M[O + 7] = M[O + 11] = 0; M[O + 15] = 1;
  }
  var A1 = 0, A2 = 0;   // ángulos de los dos tramos (0 = hacia abajo, + = adelante)
  function ik(jx, jz, tx, tz, a, b, sg) {
    var dx = tx - jx, dz = tz - jz, L = Math.hypot(dx, dz), m = a + b - 0.03, n = Math.abs(a - b) + 0.05, k; if (L > m) { k = m / L; dx *= k; dz *= k; L = m; } else if (L < n) { k = n / (L || 1e-4); dx *= k; dz *= k; L = n; }
    A1 = Math.atan2(dx, -dz) + sg * Math.acos(clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1)); A2 = Math.atan2(dx - Math.sin(A1) * a, -(dz + Math.cos(A1) * a));
  }
  function ang(a, b) { return Math.atan2(b[0] - a[0], a[2] - b[2]); }
  function len(a, b) { return Math.hypot(b[0] - a[0], b[2] - a[2]); }

  /* q: [0 cadera x, 1 cadera z, 2 inclinación, 3 lomo, 4 cuello, 5 cabeza, 6 giro cabeza, 7 ladeo, 8 cola, 9 hocico,
        10.. delanteras: x z (der), x z (izq) · 14.. traseras: x z corvejón (der), x z corvejón (izq), 20 cola de lado, 21 giro cuello] */
  var NQ = 22, GQ = new Float32Array(NQ);
  function parado(S, q) { var J = S.J; q[0] = J.hh[0]; q[1] = J.hh[2]; q[2] = q[3] = q[4] = q[5] = q[6] = q[7] = q[8] = q[9] = q[20] = q[21] = 0; q[10] = q[12] = J.fp[0]; q[11] = q[13] = J.fp[2]; q[14] = q[17] = J.hp[0]; q[15] = q[18] = J.hp[2]; q[16] = q[19] = ang(J.ho, J.hp); }
  // paso de cuatro tiempos, trote, galope: dónde va cada pata según la fase u (0..1)
  function marcha(S, q, u, m) {
    parado(S, q); var J = S.J, sz = S.size, g = ss(4.0, 5.2, m), t = ss(1.3, 1.9, m) * (1 - g), w = 1 - t - g, st = zancada(S, m), du = 0.64 * w + 0.46 * t + 0.30 * g, amp = Math.min(3.9 * sz + 1.2 * g * sz, du * st * 0.5), up = (0.9 * w + 1.5 * t + 2.5 * g) * sz, c = Math.cos(u * TAU), s = Math.sin(u * TAU);
    var OF = [[0.75, 0.5, 0.55], [0.25, 0, 0.42], [0.5, 0, 0.12], [0, 0.5, 0]], i;   // delantera der, izq; trasera der, izq (caminar, trotar, galopar)
    for (i = 0; i < 4; i++) {
      var o = OF[i], of = o[0] * w + o[1] * t + o[2] * g, p = u + of; p -= Math.floor(p); var x, z = 0, fx = 0, k;
      if (p < du) x = 1 - 2 * p / du; else { k = (p - du) / (1 - du); x = -Math.cos(k * Math.PI); z = Math.sin(k * Math.PI); fx = Math.sin(k * Math.PI) * (1 - k * 0.5); }
      if (i < 2) { q[10 + i * 2] = J.fp[0] + x * amp + 0.7 * g * sz; q[11 + i * 2] = J.fp[2] + z * up; } else { k = 14 + (i - 2) * 3; q[k] = J.hp[0] + x * amp + 0.9 * g * sz; q[k + 1] = J.hp[2] + z * up; q[k + 2] += -0.75 * fx + 0.28 * x * (1 - z); }
    }
    q[1] += sz * (-0.25 + 0.10 * Math.cos(u * 2 * TAU) * (w + t) + (0.9 * s) * g); q[2] = 0.02 * Math.sin(u * 2 * TAU) * (w + t) + 0.13 * Math.sin(u * TAU + 2.2) * g; q[3] = -0.34 * Math.cos(u * TAU - 0.5) * g; q[4] = -0.10 * w - 0.25 * t - 0.60 * g + 0.05 * Math.cos(u * 2 * TAU + 0.6); q[5] = 0.06 * w + 0.15 * t + 0.48 * g; q[8] = 0.15 * t - 0.35 * g; return q;
  }
  function zancada(S, m) { var g = ss(4.0, 5.2, m), t = ss(1.3, 1.9, m) * (1 - g), w = 1 - t - g; m /= Math.sqrt(S.size); return 16 * S.size * (w * (0.30 + 0.34 * m) + t * (0.42 + 0.30 * m) + g * (0.95 + 0.22 * m)); }

  // lo que hace cuando no va a ningún lado. modo: 'sit' 'lie' 'sleep' 'lick' 'sniff' 'scratch' 'bark' 'stand'
  function quieto(S, q, modo, now, sd) {
    parado(S, q); var J = S.J, k = S.size, H = J.hh[2], br = Math.sin(now * 2.1 + sd), lu = now / 2.3 + sd * 3, n = Math.floor(lu), f = lu - n, l0 = (rnd(n, sd) - 0.5) * 1.5, l1 = (rnd(n + 1, sd) - 0.5) * 1.5; q[6] = (l0 + (l1 - l0) * ss(0.75, 0.95, f)) * 0.55; q[21] = q[6] * 0.55; q[2] = br * 0.006; q[20] = Math.sin(now * 1.3 + sd) * 0.25; q[5] = (rnd(n, sd + 4) - 0.4) * 0.25;
    switch (modo) {
      case 'sit': case 'lick': case 'scratch': case 'pant':
        var lf = S.cat ? 0.86 : 0.80; q[2] = lf + br * 0.01; q[1] = (S.cat ? 1.25 : 2.35 * k); q[0] = J.hh[0] + 1.5 * k; q[4] = 0.10; q[5] = -lf + 0.14 + (rnd(n, sd + 4) - 0.4) * 0.2; q[8] = S.cat ? -0.75 : -1.0;
        var D = J.fs[0] - J.hh[0], dz = J.fs[2] - J.hh[2], sx = q[0] + D * Math.cos(lf) - dz * Math.sin(lf); q[10] = q[12] = sx - 0.25 * k; q[14] = q[17] = q[0] + 2.7 * k; q[16] = q[19] = 1.42; if (!S.cat) q[20] = Math.sin(now * 7 + sd) * 0.45 * (0.5 + 0.5 * Math.sin(now * 0.4 + sd)); else q[20] = 0.9;
        if (modo === 'pant') { q[9] = 0.34 + 0.07 * Math.sin(now * 17); q[2] += 0.012 * Math.sin(now * 17); q[5] += 0.1; }
        if (modo === 'lick') { var lc = Math.sin(now * 5.2); q[12] = sx + 1.1 * k; q[13] = J.fs[2] * 0.95 + 0.25 * k * lc; q[4] = -0.55; q[5] = -lf - 0.35 + 0.16 * lc; q[6] = -0.35; q[21] = -0.2; }
        if (modo === 'scratch') { var sc = Math.sin(now * 32); q[14] = sx + 0.6 * k + 0.55 * k * sc; q[15] = J.hd[2] * 0.66 + 0.5 * k * sc; q[16] = 0.9; q[7] = 0.5; q[6] = 0.5; q[21] = 0.3; q[2] -= 0.10; }
        break;
      case 'lie': case 'sleep':
        q[1] = 2.1 * k; q[0] = J.hh[0]; q[2] = -0.02 + br * 0.012; q[10] = J.fp[0] + 3.0 * k; q[12] = J.fp[0] + 2.6 * k; q[14] = q[17] = J.hp[0] + 2.9 * k; q[16] = q[19] = 1.45; q[4] = 0.02; q[5] = 0; q[8] = -0.95; q[20] = 0.5 + 0.1 * Math.sin(now * 0.7);
        if (modo === 'sleep') { q[4] = -0.92; q[5] = 0.80; q[6] = 0.25; q[21] = 0.2; q[10] = J.fp[0] + 2.2 * k; } break;
      case 'sniff': q[4] = -1.28 + 0.06 * Math.sin(now * 9); q[5] = 0.20 + 0.10 * Math.sin(now * 2.3 + sd); q[21] = Math.sin(now * 0.9 + sd) * 0.45; q[6] = Math.sin(now * 1.7 + sd) * 0.3; q[2] = -0.10; q[1] -= 0.25 * k; q[10] += 0.9 * k; q[12] -= 0.5 * k; q[20] = Math.sin(now * 9) * 0.4; break;
      case 'bark': var bb = Math.max(0, Math.sin(now * 9.5)) * (Math.sin(now * 1.9) > -0.5 ? 1 : 0); q[4] = 0.18 + 0.22 * bb; q[5] = -0.05 + 0.20 * bb; q[9] = 0.12 + 0.55 * bb; q[1] -= 0.45 * k; q[2] = 0.03 + 0.05 * bb; q[10] += 0.7 * k; q[12] += 0.3 * k; q[0] -= 0.5 * bb * k; q[6] = q[21] = 0; q[8] = 0.35; q[20] = Math.sin(now * 14) * 0.18; break;
      default: q[20] = Math.sin(now * 8 + sd) * 0.45 * ss(0.1, 0.6, Math.sin(now * 0.5 + sd * 3)); q[0] += Math.sin(now * 0.55 + sd) * 0.25 * k; break;
    }
    return q;
  }
  function arma(S, q, M) {   // de los números a las 16 matrices (M[0..15] = la entidad ya puesta)
    var J = S.J, L = S.L || (S.L = { fu: len(J.fs, J.fe), fl: len(J.fe, J.fp), hu: len(J.hh, J.hk), hl: len(J.hk, J.ho), hm: len(J.ho, J.hp), a1: ang(J.fs, J.fe), a2: ang(J.fe, J.fp), a3: ang(J.hh, J.hk), a4: ang(J.hk, J.ho), a5: ang(J.ho, J.hp) }), th = q[2], C0 = Math.cos(th), S0 = Math.sin(th), i, k;
    for (k = 0; k < 3; k++) M[12 + k] += M[k] * (q[0] - J.hh[0]) + M[8 + k] * (q[1] - J.hh[2]);
    joint(M, 0, 0, [J.hh[0], 0, J.hh[2]], 1, th, 0, 0);
    joint(M, 1, 0, J.sp, 1, q[3], q[21] * 0.15, 0); joint(M, 2, 1, J.nk, 1, q[4], q[21], 0); joint(M, 3, 2, J.hd, 1, q[5], q[6], q[7]); joint(M, 4, 0, J.ta, 1, -q[8], q[20], 0);
    if (S.cat) joint(M, 5, 4, J.tb, 1, -q[8] * 0.4, q[20] * 1.2, 0); else joint(M, 5, 3, J.jw, 1, -q[9], 0, 0);
    // el hombro, donde haya quedado
    var x = J.sp[0] - J.hh[0], z = J.sp[2] - J.hh[2], px = q[0] + x * C0 - z * S0, pz = q[1] + x * S0 + z * C0, t2 = th + q[3], C1 = Math.cos(t2), S1 = Math.sin(t2); x = J.fs[0] - J.sp[0]; z = J.fs[2] - J.sp[2]; var fx = px + x * C1 - z * S1, fz = pz + x * S1 + z * C1;
    for (i = 0; i < 2; i++) {
      var sy = i ? -1 : 1, o = 6 + i * 2; ik(fx, fz, q[10 + i * 2], q[11 + i * 2], L.fu, L.fl, -1); var d1 = A1 - L.a1, d2 = A2 - L.a2; joint(M, o, 1, J.fs, sy, d1 - t2, 0, 0); joint(M, o + 1, o, J.fe, sy, d2 - d1, 0, 0);
      o = 10 + i * 3; var h = 14 + i * 3, am = q[h + 2], hx = q[h] - Math.sin(am) * L.hm, hz = q[h + 1] + Math.cos(am) * L.hm; ik(q[0], q[1], hx, hz, L.hu, L.hl, 1); d1 = A1 - L.a3; d2 = A2 - L.a4; var d3 = am - L.a5;
      joint(M, o, 0, J.hh, sy, d1 - th, 0, 0); joint(M, o + 1, o, J.hk, sy, d2 - d1, 0, 0); joint(M, o + 2, o + 1, J.ho, sy, d3 - d2, 0, 0);
    }
  }
  // qué hace un perro parado: cada 7 s, otra cosa
  function rutina(now, sd, cat) { var n = Math.floor(now / 7 + sd), r = rnd(n, sd); if (cat) return 'sit'; return r < 0.24 ? 'sit' : r < 0.40 ? 'pant' : r < 0.58 ? 'sniff' : r < 0.70 ? 'scratch' : r < 0.84 ? 'lie' : 'stand'; }
  /* e: la entidad · s: su estado de dibujo (modelos3d.js: ang, spd, md, tr) · o: { cat, modo, run, fur, look, key } */
  function quad(e, s, o, G, dt, zg) {
    var sd = s.sd || (s.sd = 1 + rnd(Math.round(e.x * 3 + e.y * 7), 3) * 50), md = s.an3; if (!md) {
      var lk = o.look, C, key, mk; if (o.cat) { C = lk && lk.body ? deColor(rgb(lk.body), lk.belly, { pat: lk.stripes ? 'atigrado' : '' }) : deColor(o.fur.slice(0, 3), null, { pat: rnd(3, sd) > 0.4 ? 'atigrado' : 'manchas' }); mk = gato; key = 'g|' + C.a.join() + C.pat; }
      else if (lk && lk.body) { C = lk.skin === 'pelado' || lk.hairless ? PE.viringo : deColor(rgb(lk.body), lk.belly, { d: rgb(lk.ear) || undefined }); if (!C.d) C.d = mulc(C.a, 0.55); var R1 = RAZA[Math.round(C.a[0] + C.a[1]) % RAZA.length][1]; mk = function () { return perro(R1); }; key = 'p|' + C.a.map(Math.round).join() + R1.ear; }
      else { var R = RAZA[Math.floor(rnd(7, sd) * RAZA.length)]; C = PE[R[0]]; mk = function () { return perro(R[1]); }; key = 'r|' + R[0]; }
      md = s.an3 = modelo(key, mk, C); if (!md) return null; s.q = new Float32Array(NQ); s.q0 = new Float32Array(NQ); parado(md.S, s.q); s.q0.set(s.q); s.mw = 0; s.gu = rnd(5, sd); s.am = new Float32Array(256);
    }
    var S = md.S, now = (G && G.clock) || 0, v = s.spd / 16, mv = s.spd > 3, i, k, q = s.q, T = GQ; s.mw += ((mv ? 1 : 0) - s.mw) * Math.min(1, dt * 9);
    if (!mv || s.mw < 0.98) { quieto(S, T, mv ? 'stand' : o.modo || rutina(now, sd, o.cat), now, sd); k = Math.min(1, dt * 5.5); for (i = 0; i < NQ; i++) s.q0[i] += (T[i] - s.q0[i]) * (i === 9 || (o.modo === 'bark') ? Math.min(1, dt * 22) : (i === 14 || i === 15 || i === 13 || i === 12) ? Math.min(1, dt * 14) : k); }
    if (s.mw > 0.02) { s.gu += s.md / zancada(S, Math.max(0.4, o.run ? Math.max(v, 4.6) : v)); marcha(S, T, s.gu, o.run ? Math.max(v, 4.6) : v); T[20] = Math.sin(now * (o.run ? 5 : 9) + sd) * 0.30; T[21] = clamp((s.tr || 0) * 0.10, -0.4, 0.4); if (o.run) T[8] = -0.9; for (i = 0; i < NQ; i++) q[i] = s.q0[i] + (T[i] - s.q0[i]) * s.mw; } else for (i = 0; i < NQ; i++) q[i] = s.q0[i];
    var M = s.am, c = Math.cos(s.ang), n = Math.sin(s.ang); M[0] = c; M[1] = n; M[2] = 0; M[3] = 0; M[4] = -n; M[5] = c; M[6] = 0; M[7] = 0; M[8] = 0; M[9] = 0; M[10] = 1; M[11] = 0; M[12] = e.x; M[13] = e.y; M[14] = zg + (e.z || 0); M[15] = 1; arma(S, q, M);
    return { mesh: md.mesh, mats: M, nb: 16, atts: [], alpha: 1, flash: 0, tint: null, ang: s.ang, shadow: true, h: S.cat ? 8 : 13 };
  }

  /* ================= AVES =================
     Huesos: 0 cuerpo · 1/2 ala derecha (brazo, mano) · 3/4 ala izquierda · 5 cuello y cabeza · 6/7 patas · 8 cola. Dos mallas: con las alas
     plegadas (posada, caminando) y con las alas abiertas (volando). */
  var AV = {
    paloma: { k: 1, body: [104, 110, 122], wing: [140, 146, 156], bar: [44, 44, 52], head: [70, 76, 92], iri: [70, 118, 96], beak: [52, 46, 46], leg: [176, 72, 66], eye: [206, 96, 30], span: 5.6, neck: 1 },
    titina: { k: 1, body: [142, 147, 155], wing: [158, 163, 170], bar: [64, 64, 72], head: [96, 104, 118], iri: [84, 140, 112], beak: [59, 52, 54], leg: [186, 82, 70], eye: [224, 122, 42], span: 5.5, neck: 1 },
    gallinazo: { k: 1.9, body: [36, 33, 34], wing: [44, 40, 40], bar: [30, 28, 29], head: [78, 66, 66], iri: [60, 50, 50], beak: [196, 184, 164], leg: [150, 142, 132], eye: [70, 40, 30], span: 7.2, neck: 1.25, calvo: true }
  };
  function aveMesh(kind, fly, lv) {
    var A = AV[kind] || AV.paloma, g = GT(), F = g.f, mn = F.mn, cap = F.cap, ell = F.ell, L = [], h = [0.20, 0.36][lv], nk = A.neck;
    function body(x, y, z) { var a = Math.abs(y), d = ell(x * 0.94 + (z - 2.3) * 0.25, y, z - x * 0.28, 0, 0, 2.3, 2.15, 1.05, 1.05); d = mn(d, cap(x, y, z, 1.3, 0, 2.9, 1.9, 0, 3.9 * nk, 0.72, 0.42), 0.5); if (!fly) { d = mn(d, ell(x + 0.55, a, z - x * 0.30, 0, 0.82, 2.35, 2.35, 0.36, 0.78), 0.18); d = mn(d, cap(x, a, z, -1.6, 0.55, 1.95, -3.3, 0.22, 1.55, 0.34, 0.10), 0.2); } var t = ell(x + 3.1, y, z - 1.75 + (x + 3.1) * -0.18, 0, 0, 0, 1.35, fly ? 1.05 : 0.55, 0.15); return mn(d, t, 0.25); }
    L.push(g.sculpt(body, [-4.9, -1.8, 0.7, 2.9, 1.8, 4.6 * nk], h, function (p, n) {
      var w = !fly && Math.abs(p[1]) > 0.62 && p[0] < 1.1 && p[2] > 1.3, c = w ? A.wing : A.body, sh = 0.86 + 0.28 * N(p[0] * 2.5, p[1] * 2.5, p[2] * 2.5), nkk = ss(2.9, 3.4, p[2]); if (w) { var bx = p[0] + p[2] * 0.3; if (!A.calvo && (Math.abs(bx + 0.95) < 0.20 || Math.abs(bx + 1.75) < 0.20)) c = A.bar; if (p[0] < -2.2) c = A.bar; } if (p[0] < -3.9) c = A.bar; c = mixc(c, A.head, nkk * 0.8); if (!A.calvo) c = mixc(c, n[1] * n[1] > 0.3 ? A.iri : [104, 82, 118], ss(2.7, 3.1, p[2]) * ss(4.1, 3.6, p[2]) * 0.55);
      return [mulc(c, sh), 2, p[0] < -2.4 && Math.abs(p[1]) < 0.7 ? 8 : 0, 5, ss(2.9, 3.9, p[2]) * (p[0] > 0.9 ? 1 : 0), 0]; }, 0.3));
    var hz = 4.05 * nk, hx = 2.05;
    L.push(g.sculpt(function (x, y, z) { var d = ell(x, y, z, hx + 0.1, 0, hz + 0.1, 0.62, 0.50, 0.52); d = mn(d, cap(x, y, z, hx + 0.5, 0, hz, hx + (A.calvo ? 1.25 : 1.12), 0, hz - 0.16, 0.19, 0.06), 0.12); return d; }, [hx - 0.8, -0.8, hz - 0.8, hx + 1.6, 0.8, hz + 0.9], h * 0.62, function (p) { var b = p[0] > hx + 0.62; return [b ? A.beak : A.head, b ? 4 : A.calvo ? 1 : 2, 5, 5, 0, 0]; }, 0.2));
    [1, -1].forEach(function (s) {
      L.push(g.sculpt(function (x, y, z) { return Math.hypot(x - hx - 0.28, y - s * 0.44, z - hz - 0.16) - 0.115; }, [hx, s * 0.44 - 0.25, hz - 0.1, hx + 0.55, s * 0.44 + 0.25, hz + 0.42], 0.08, function (p) { return [Math.hypot(p[0] - hx - 0.28, p[2] - hz - 0.16) < 0.055 ? [6, 6, 6] : A.eye, 6, 5, 5, 0, 0]; }, 0.1));
      L.push(g.sculpt(function (x, y, z) { var Y = s * y, d = cap(x, Y, z, 0.05, 0.42, 1.6, 0.0, 0.45, 0.12, 0.13, 0.085); d = Math.min(d, cap(x, Y, z, 0, 0.45, 0.1, 0.75, 0.62, 0.07, 0.085, 0.05), cap(x, Y, z, 0, 0.45, 0.1, 0.78, 0.36, 0.07, 0.085, 0.05), cap(x, Y, z, 0, 0.45, 0.1, -0.4, 0.45, 0.07, 0.08, 0.05)); return d; }, [-0.7, s > 0 ? 0.1 : -0.9, -0.1, 1.1, s > 0 ? 0.9 : -0.1, 1.9], lv ? 0.17 : 0.12, function () { return [A.leg, 4, s > 0 ? 6 : 7, 0, 0, 0]; }, 0.2));
      if (!fly) return; var sp = A.span, e0 = sp * 0.42;   // ala abierta: borde de ataque, dedos al final
      L.push(g.sculpt(function (x, y, z) { var Y = s * y - 0.55, k = Y / sp, ch = (1.35 - 0.35 * k) * (Y < 0 ? 0 : 1), lead = 1.15 + 0.9 * Math.sin(clamp(k, 0, 1) * 2.4) - 1.5 * k * k, cx = lead - ch * 1.0, fin = k > 0.66 ? 0.25 * (0.5 + 0.5 * Math.cos((x - lead) * 7.0)) * (k - 0.66) * 3 * (A.calvo ? 2.2 : 1) : 0, dx = Math.abs(x - cx) - ch * (k > 0.8 ? Math.sqrt(Math.max(0, 1 - (k - 0.8) * (k - 0.8) * 22)) : 1), dz = Math.abs(z - 2.75 - 0.10 * (1 - Math.pow((x - cx) / 1.4, 2))) - 0.11, dy = Math.max(-Y - 0.25, Y - sp); return Math.max(dx * 0.7 + fin, dz, dy); }, [-2.7, s > 0 ? 0.2 : -0.7 - sp, 2.3, 2.4, s > 0 ? 0.7 + sp : -0.2, 3.2], lv ? 0.26 : 0.19, function (p, n) { var Y = Math.abs(p[1]) - 0.55, tip = Y > sp * 0.62, c = tip || p[0] < -1.25 ? A.bar : A.wing; if (!A.calvo && n[2] > 0 && Math.abs(p[0] + 0.55) < 0.14) c = A.bar; if (n[2] < -0.3 && !A.calvo) c = mixc(c, [214, 214, 216], 0.5); var st = 0.82 + 0.26 * Math.abs(Math.sin(Y * 4.2 + p[0] * 0.5)); return [mulc(c, st), 2, s > 0 ? 1 : 3, s > 0 ? 2 : 4, ss(e0 - 0.5, e0 + 0.5, Y), 0]; }, 0.35));
    });
    var m = junta(L); ST.v += m.n; return m;
  }
  function aveModelo(kind, fly) { var key = 'av|' + kind + fly, r = MESH[key]; if (r !== undefined) return r; var t = performance.now(); r = null; try { var a = aveMesh(kind, fly, 1); a.lods = [null, a, null]; a.req = { near: 1 }; luego(function () { a.lods[0] = aveMesh(kind, fly, 0); }); r = a; ST.n++; } catch (e) { console.warn('[ACHORADO] ave', e); } ST.ms += performance.now() - t; return (MESH[key] = r); }
  var JA = [[0, 0.5, 2.75], [0, 0, 2.75], [1.5, 0, 3.0], [0, 0.45, 1.6], [-2.2, 0, 1.9]];
  /* E: matriz de donde va (ya girada) · o: { posada, flap (rad), plan (0 aletea .. 1 planea), paso (fase de caminar o null), pica 0..1, mira } */
  function ave(kind, E, o, M, esc) {
    var A = AV[kind] || AV.paloma, m = aveModelo(kind, !o.posada); if (!m) return null; var k = A.k * 0.62 * (esc || 1), i; M = M || new Float32Array(144); for (i = 0; i < 12; i++) M[i] = E[i] * k; M[12] = E[12]; M[13] = E[13]; M[14] = E[14]; M[3] = M[7] = M[11] = 0; M[15] = 1;
    var fl = o.flap || 0, e0 = A.span * 0.42 + 0.55, J1 = [0, e0, 2.75], pc = o.pica || 0, w = o.paso, hb = 0; joint(M, 0, 0, JA[1], 1, o.posada ? -0.75 * pc : o.pitch || 0, 0, 0);
    joint(M, 1, 0, JA[0], 1, 0, 0, fl); joint(M, 2, 1, J1, 1, 0, 0, fl * 0.55 - 0.18 * (1 - (o.plan || 0))); joint(M, 3, 0, JA[0], -1, 0, 0, -fl); joint(M, 4, 3, J1, -1, 0, 0, -fl * 0.55 + 0.18 * (1 - (o.plan || 0)));
    if (w !== null && w !== undefined) { var f = w * 2 - Math.floor(w * 2); hb = f < 0.25 ? f * 4 : 1 - (f - 0.25) / 0.75; }   // la cabeza se adelanta de golpe y espera al cuerpo
    joint(M, 5, 0, JA[2], 1, -1.0 * pc - 0.25 * hb + (o.posada ? 0 : -0.55), o.mira || 0, 0); for (i = 0; i < 3; i++) M[5 * 16 + 12 + i] += M[i] * 0.55 * hb;
    var lg = o.posada ? (w === null || w === undefined ? 0 : Math.sin(w * TAU) * 0.55) : -1.35, un = o.posada ? 0.75 * pc : 0; joint(M, 6, 0, JA[3], 1, lg + un, 0, 0); joint(M, 7, 0, JA[3], -1, (o.posada ? -lg : lg) + un, 0, 0); joint(M, 8, 0, JA[4], 1, o.posada ? 0.1 * pc : 0, 0, 0);
    return { mesh: m, mats: M, nb: 9, atts: [], alpha: 1, flash: 0, tint: null, shadow: true, h: 5 * k };
  }
  function warm() { /* se esculpen al verse por primera vez: 20 a 40 ms cada uno */ }
  ACH.animales3d = { quad: quad, ave: ave, AV: AV, PE: PE, RAZA: RAZA, warm: warm, stats: function () { return ST; }, modelo: modelo, aveModelo: aveModelo };
})();
