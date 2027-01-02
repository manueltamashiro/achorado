/* ACHORADO — js/engine/paisaje3d.js «Árboles y palmeras de verdad» (v6 de la vista 3D isométrica) — contrato juego/ISO3D.md «Realismo (v6)»
 * Antes los árboles de la vista 3D eran su sprite «inflado» (cubitos con el arte pegado: se veían de Minecraft). Esto los arma de
 * nuevo, en código y sin archivos, con lo que dice su sprite:
 *   - la silueta da el alto total, el ancho de la copa, dónde empieza la copa y el grosor del tronco;
 *   - los colores de la copa dan tres verdes (sombra, base, luz) y, si hay, las flores (el jacarandá morado, una buganvilla);
 *   - el tronco toma el color de su sprite fila por fila (los troncos pintados de blanco de las avenidas limeñas salen solos).
 * Árbol de hoja ancha (ficus, molle, jacarandá): tronco con raíces y ramas, la copa como un racimo de masas de follaje con bultos
 * (ruido) y su propio sombreado (más oscura abajo y adentro, más clara arriba). Palmera (k con «palm»): tronco con anillos y una
 * curva, el capitel, pencas con folíolos en V y dientes, las pencas secas colgando, racimos de dátiles. La palmera seca (palmeraSeca)
 * sale con pencas pajizas.
 * Unidades: px de mundo (como el sprite: 1 px de alto = 1 unidad). Un solo hueso (0). Material: −0.8 follaje (luz que pasa por la hoja,
 * ver FS_M de iso3d.js), −0.2 corteza (mate). Mallas con índices (humanos3d.js lib.Geo).
 * API: ACH.paisaje3d = { tree(I, k) → malla (I = píxeles de modelos3d.js), stats() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var STATS = { trees: 0, palms: 0, fails: 0, ms: 0 };
  var FOL = 8, FROND = 9, BARK = 16, PALM = 17;   // cortezas de agreste.js

  function H() { return ACH.humanos3d && ACH.humanos3d.lib; }
  function rnd(seed, k) { var x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }

  /* ---------------- lo que dice el sprite ---------------- */
  function analyze(I) {
    var w = I.w, h = I.h, d = I.d, x, y, i;
    var rows = [], top = -1, bot = -1, maxW = 0;
    for (y = 0; y < h; y++) {
      var x0 = -1, x1 = -1, n = 0;
      for (x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3] >= 160) { if (x0 < 0) x0 = x; x1 = x; n++; } }
      rows.push({ x0: x0, x1: x1, n: n });
      if (n) { if (top < 0) top = y; bot = y; maxW = Math.max(maxW, x1 - x0 + 1); }
    }
    if (top < 0) return null;
    bot = Math.min(bot, I.ay);
    // la copa empieza (de abajo para arriba) en la primera fila ancha
    var cb = bot;
    for (y = bot; y >= top; y--) if (rows[y].n >= maxW * 0.45) { cb = y; break; }
    var cx = 0, cn = 0;
    for (y = top; y <= cb; y++) if (rows[y].n) { cx += (rows[y].x0 + rows[y].x1) / 2; cn++; }
    cx = cn ? cx / cn - I.ax : 0;
    // grosor del tronco: el tramo opaco alrededor del ancla, unas filas sobre el pie
    var tw = 3;
    var ty = Math.max(cb, bot - 3);
    if (rows[ty] && rows[ty].n) {
      var ax = Math.max(0, Math.min(w - 1, I.ax)), l = ax, r = ax;
      while (l > 0 && d[(ty * w + l - 1) * 4 + 3] >= 160) l--;
      while (r < w - 1 && d[(ty * w + r + 1) * 4 + 3] >= 160) r++;
      if (d[(ty * w + ax) * 4 + 3] >= 160) tw = Math.max(2, Math.min(maxW * 0.3, r - l + 1));
    }
    // colores de la copa
    var greens = [], flow = [], fr = 0, fg = 0, fb = 0;
    for (y = top; y <= cb + Math.round((bot - cb) * 0.15); y++) for (x = 0; x < w; x++) {
      i = (y * w + x) * 4; if (d[i + 3] < 160) continue;
      var R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), sat = mx - mn;
      if (sat > 45 && (R > G + 25 || B > G + 15) && mx > 70) { flow.push([R, G, B]); fr += R; fg += G; fb += B; }
      else greens.push([R, G, B]);
    }
    function lum(c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; }
    greens.sort(function (a, b) { return lum(a) - lum(b); });
    function q(f) { var n = greens.length; if (!n) return [70, 110, 50]; var a = greens[Math.min(n - 1, Math.floor(n * f))], b = greens[Math.min(n - 1, Math.floor(n * Math.min(1, f + 0.06)))]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }
    var total = greens.length + flow.length;
    var flower = flow.length > total * 0.07 ? [fr / flow.length, fg / flow.length, fb / flow.length] : null;
    // color del tronco por fila (del pie a la copa)
    var bark = [];
    for (y = bot; y >= top; y--) {
      var sr = 0, sg = 0, sb = 0, sn = 0, a0 = Math.round(I.ax - tw / 2), a1 = Math.round(I.ax + tw / 2);
      for (x = Math.max(0, a0); x <= Math.min(w - 1, a1); x++) { i = (y * w + x) * 4; if (d[i + 3] < 160) continue; sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; sn++; }
      bark.push(sn ? [sr / sn, sg / sn, sb / sn] : null);
    }
    return { w: w, h: h, top: top, bot: bot, cb: cb, maxW: maxW, cx: cx, tw: tw, deep: q(0.12), base: q(0.5), light: q(0.88), flower: flower, bark: bark,
      H: bot - top + 1, trunkH: bot - cb, crownH: cb - top + 1 };
  }
  function barkAt(A, z, def) {   // el color del tronco a la altura z (fila del sprite)
    var k = Math.max(0, Math.min(A.bark.length - 1, Math.round(z)));
    for (var j = 0; j < 4; j++) { var c = A.bark[Math.min(A.bark.length - 1, k + j)]; if (c) return c; }
    return def;
  }

  /* ---------------- tubo (tronco, ramas, raquis): eje por puntos, radio por t ---------------- */
  function tube(G, L, pts, rad, nu, attr) {
    var n = pts.length - 1;
    L.surf(G, nu, n, function (u, v, o) {
      var j = Math.round(v * n), p = pts[j], pa = pts[Math.max(0, j - 1)], pb = pts[Math.min(n, j + 1)];
      var t = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], tl = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl];
      var up = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
      var a = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], al = Math.hypot(a[0], a[1], a[2]) || 1; a = [a[0] / al, a[1] / al, a[2] / al];
      var b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]];
      var th = u * Math.PI * 2, r = rad(v, th), c = Math.cos(th) * r, s = Math.sin(th) * r;
      o.p = [p[0] + a[0] * c + b[0] * s, p[1] + a[1] * c + b[1] * s, p[2] + a[2] * c + b[2] * s]; o.c = p;
    }, attr);
  }

  /* ---------------- árbol de hoja ancha ---------------- */
  // cuántas hojas sueltas por copa (la malla se comparte entre todos los árboles del mismo dibujo)
  var LEAVES = 6600, LF = 30; try { if (window.matchMedia('(pointer: coarse)').matches) { LEAVES = 1700; LF = 16; } } catch (e) { /* sin matchMedia */ }
  function broadleaf(A, seed, far) {
    var L = H(), G = new L.Geo(), R = A.maxW / 2, crownH = Math.max(10, A.crownH), trunkH = Math.max(4, A.trunkH);
    var Rz = crownH * 0.5, czc = trunkH + crownH * 0.5, cxc = A.cx * 0.6, Ry = R * 0.88;
    var r0 = Math.max(1.4, Math.min(A.tw / 2, A.maxW * 0.06, 4.5)), defBark = [96, 74, 56];
    // tronco: raíces abajo, se adelgaza y se mete en la copa
    var tTop = trunkH + crownH * 0.4, lean = (rnd(seed, 1) - 0.5) * 0.12;
    var tp = []; for (var j = 0; j <= 12; j++) { var t = j / 12, z = t * tTop; tp.push([cxc * t * 0.8 + Math.sin(t * 2.4 + seed) * r0 * 0.4, lean * z, z]); }
    tube(G, L, tp, function (v, th) {
      var z = v * tTop, flare = 1 + 0.7 * Math.exp(-z / 2.2) * (0.7 + 0.3 * Math.abs(Math.sin(th * 2.5 + seed)));
      return r0 * (1 - 0.45 * v) * flare * (1 + 0.06 * L.vnoise(th * 3, z * 0.4, seed));
    }, 10, function (u, v, p, n) {
      var c = barkAt(A, p[2], defBark), k = 0.82 + 0.3 * L.vnoise(p[0] * 0.9, p[1] * 0.9, p[2] * 0.25) + 0.05 * Math.sin(u * 40);
      if (p[2] > trunkH) c = L.mixc(c, defBark, 0.5);
      return [L.shc(c, k), BARK, 0, 0, 0];
    });
    // ramas: del tronco hacia las masas de la copa
    var nb = 3 + Math.floor(rnd(seed, 2) * 2), blobs = [];
    for (var b = 0; b < nb; b++) {
      var ang = b / nb * Math.PI * 2 + rnd(seed, 10 + b) * 0.8, z0 = trunkH * (0.75 + 0.2 * rnd(seed, 20 + b)) + crownH * 0.05;
      var ex = cxc + Math.cos(ang) * R * 0.55, ey = Math.sin(ang) * Ry * 0.55, ez = czc + Rz * (0.05 + 0.35 * rnd(seed, 30 + b));
      var bp = [], o0 = [tp[Math.round(z0 / tTop * 12)][0], tp[Math.round(z0 / tTop * 12)][1], z0];
      for (var k2 = 0; k2 <= 6; k2++) { var s = k2 / 6; bp.push([L.mix(o0[0], ex, s), L.mix(o0[1], ey, s), L.mix(z0, ez, Math.pow(s, 0.7))]); }
      tube(G, L, bp, function (v) { return r0 * 0.55 * (1 - 0.65 * v); }, 6, function (u, v, p) { return [L.shc(defBark, 0.75 + 0.2 * L.vnoise(p[0], p[1], p[2])), BARK, 0, 0, 0]; });
      blobs.push([ex, ey, ez, 0.42 + 0.1 * rnd(seed, 40 + b)]);
    }
    // masas de follaje: una central y un anillo (más arriba que abajo); juntas dan la silueta de la copa del sprite
    blobs.push([cxc, 0, czc + Rz * 0.08, 0.52]);
    var ring = 7;
    for (var q = 0; q < ring; q++) {
      var a2 = q / ring * Math.PI * 2 + rnd(seed, 50 + q) * 0.5, up = rnd(seed, 60 + q);
      blobs.push([cxc + Math.cos(a2) * R * (0.46 + 0.2 * rnd(seed, 64 + q)), Math.sin(a2) * Ry * (0.46 + 0.2 * rnd(seed, 65 + q)), czc + Rz * (up - 0.4) * 1.15, 0.30 + 0.17 * rnd(seed, 70 + q)]);
    }
    blobs.push([cxc + R * 0.08, -R * 0.05, czc + Rz * 0.55, 0.45]);
    for (var q3 = 0; q3 < 13; q3++) {   // matas chicas en el borde: la silueta se rompe como una copa de verdad
      var a3 = q3 * 2.39996 + seed, e3 = (rnd(seed, 110 + q3) - 0.4) * 1.6;
      blobs.push([cxc + Math.cos(a3) * Math.cos(e3) * R * 0.80, Math.sin(a3) * Math.cos(e3) * Ry * 0.80, czc + Math.sin(e3) * Rz * 0.84, 0.16 + 0.12 * rnd(seed, 120 + q3)]);
    }
    var fl = A.flower, sKy = Rz / R;
    blobs.forEach(function (bl, bi) {
      var rr = bl[3] * R, rz = bl[3] * R * Math.max(0.55, Math.min(1.1, sKy)) * 0.95, c0 = [bl[0], bl[1], bl[2]];
      L.surf(G, far ? 10 : 18, far ? 6 : 11, function (u, v, o) {
        var th = u * Math.PI * 2, ph = v * Math.PI, sp = Math.sin(ph);
        var dx = Math.cos(th) * sp, dy = Math.sin(th) * sp, dz = -Math.cos(ph);
        // bultos de follaje (dos escalas de ruido): no una esfera lisa
        var nz = L.vnoise(dx * 2.3 + bi * 7.1, dy * 2.3 + seed, dz * 2.3) * 0.5 + L.vnoise(dx * 5.1, dy * 5.1 + bi, dz * 5.1 + seed) * 0.3 + L.vnoise(dx * 11, dy * 11 + bi, dz * 11) * 0.2;
        var k = 0.60 + 0.46 * nz;
        if (dz < -0.2) k *= 1 - 0.25 * (-dz - 0.2);   // la panza de la copa, más plana
        o.p = [c0[0] + dx * rr * k, c0[1] + dy * rr * k * (Ry / R), c0[2] + dz * rz * k]; o.c = c0;
      }, function (u, v, p, n) {
        var hz = (p[2] - (czc - Rz)) / (2 * Rz), out = Math.hypot(p[0] - cxc, p[1]) / R;
        var t = L.clamp(0.05 + 0.45 * hz + 0.25 * n[2] + 0.2 * (out - 0.5), 0, 1);
        var c = t < 0.5 ? L.mixc(A.deep, A.base, t * 2) : L.mixc(A.base, A.light, (t - 0.5) * 2);
        var leaf = L.vnoise(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9), fine = L.vnoise(p[0] * 2.6, p[1] * 2.6, p[2] * 2.6);
        c = L.shc(c, 0.42 + 0.26 * leaf + 0.22 * fine);
        if (fl && L.vnoise(p[0] * 0.45 + 3, p[1] * 0.45, p[2] * 0.45) > 0.52 && n[2] > -0.3) c = L.mixc(c, L.shc(fl, 0.85 + 0.3 * fine), 0.85);
        return [c, FOL, 0, 0, 0];
      });
    });
    if (LEAVES) leaves();
    return G.done({ flora: 'tree' });
    // hojas de verdad sobre las masas: rombitos doblados, en ramilletes, que rompen la silueta (AGRESTE.md «Calidad»)
    function leaves() {
      var N = far ? LEAVES * 0.28 : LEAVES, gr = far ? 1.75 : 1, tot = 0, i, k3 = 0; blobs.forEach(function (bl) { tot += bl[3] * bl[3]; });
      function rr1() { return rnd(seed + 3.7, 500 + k3++ * 1.37); }
      blobs.forEach(function (bl, bi) {
        var n = Math.round(N * bl[3] * bl[3] / tot), rr = bl[3] * R, rz = bl[3] * R * Math.max(0.55, Math.min(1.1, sKy)) * 0.95;
        for (i = 0; i < n; i++) {
          var z = 1 - 1.75 * rr1(), a = rr1() * Math.PI * 2, h = Math.sqrt(Math.max(0, 1 - z * z)), dx = Math.cos(a) * h, dy = Math.sin(a) * h;
          var nz = L.vnoise(dx * 2.3 + bi * 7.1, dy * 2.3 + seed, z * 2.3) * 0.5 + L.vnoise(dx * 5.1, dy * 5.1 + bi, z * 5.1 + seed) * 0.3 + L.vnoise(dx * 11, dy * 11 + bi, z * 11) * 0.2, k = (0.66 + 0.46 * nz) * (0.92 + 0.30 * rr1());
          var p = [bl[0] + dx * rr * k, bl[1] + dy * rr * k * (Ry / R), bl[2] + z * rz * k], hid = false;
          for (var j = 0; j < blobs.length && !hid; j++) if (j !== bi) { var o = blobs[j], ro = o[3] * R, qx = (p[0] - o[0]) / ro, qy = (p[1] - o[1]) / (ro * Ry / R), qz = (p[2] - o[2]) / (o[3] * R * Math.max(0.55, Math.min(1.1, sKy)) * 0.95); if (qx * qx + qy * qy + qz * qz < 0.62) hid = true; }
          if (hid) continue;
          // eje de la hoja: hacia afuera y algo caída
          var t = [dx + (rr1() - 0.5) * 1.5, dy + (rr1() - 0.5) * 1.5, z * 0.5 + (rr1() - 0.75) * 1.3], tl = Math.hypot(t[0], t[1], t[2]) || 1, len = (1.2 + 1.5 * rr1()) * gr, w = len * (0.20 + 0.12 * rr1()); t = [t[0] / tl, t[1] / tl, t[2] / tl];
          var s = [t[1] * z - t[2] * dy, t[2] * dx - t[0] * z, t[0] * dy - t[1] * dx], sl = Math.hypot(s[0], s[1], s[2]) || 1; s = [s[0] / sl, s[1] / sl, s[2] / sl];
          var hz = (p[2] - (czc - Rz)) / (2 * Rz), tn = L.clamp(0.12 + 0.5 * hz + 0.25 * z, 0, 1), c = tn < 0.5 ? L.mixc(A.deep, A.base, tn * 2) : L.mixc(A.base, A.light, (tn - 0.5) * 2); c = L.shc(c, 0.62 + 0.75 * rr1());
          if (fl && L.vnoise(p[0] * 0.45 + 3, p[1] * 0.45, p[2] * 0.45) > 0.50) c = L.mixc(c, L.shc(fl, 0.8 + 0.4 * rr1()), 0.85);
          var nn = [dx * 0.8 + (rr1() - 0.5) * 0.9, dy * 0.8 + (rr1() - 0.5) * 0.9, z * 0.8 + 0.25 + (rr1() - 0.5) * 0.5], nl = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn = [nn[0] / nl, nn[1] / nl, nn[2] / nl];
          var b0 = G.n, tip = L.shc(c, 1.15), dn = -len * 0.12;
          G.vert(p, nn, L.shc(c, 0.7), FROND, 0, 0, 0);
          G.vert([p[0] + t[0] * len * 0.45 + s[0] * w, p[1] + t[1] * len * 0.45 + s[1] * w, p[2] + t[2] * len * 0.45 + s[2] * w], nn, c, FROND, 0, 0, 0);
          G.vert([p[0] + t[0] * len, p[1] + t[1] * len, p[2] + t[2] * len + dn], nn, tip, FROND, 0, 0, 0);
          G.vert([p[0] + t[0] * len * 0.45 - s[0] * w, p[1] + t[1] * len * 0.45 - s[1] * w, p[2] + t[2] * len * 0.45 - s[2] * w], nn, c, FROND, 0, 0, 0);
          G.tri(b0, b0 + 1, b0 + 2); G.tri(b0, b0 + 2, b0 + 3);
        }
      });
    }
  }

  /* ---------------- palmera ---------------- */
  function palm(A, seed, dry, far) {
    var L = H(), G = new L.Geo(), R = Math.max(14, A.maxW / 2), Ht = Math.max(20, A.trunkH + A.crownH * 0.35);
    var r0 = Math.max(1.6, Math.min(3.2, A.tw / 2)), lean = (rnd(seed, 3) - 0.5) * 0.5, defBark = [130, 112, 92];
    var green = dry ? [150, 128, 78] : A.base, gDeep = dry ? [104, 84, 52] : A.deep, gLight = dry ? [196, 176, 120] : A.light, straw = [156, 122, 74];
    // tronco: curva suave, anillos (las cicatrices de las pencas), base ensanchada
    var tp = [];
    for (var j = 0; j <= 18; j++) { var t = j / 18; tp.push([Math.sin(t * 1.6) * Ht * 0.07 * lean * 2, Math.sin(t * 1.3 + seed) * Ht * 0.02, t * Ht]); }
    tube(G, L, tp, function (v, th) {
      var z = v * Ht, ring = Math.pow(Math.max(0, Math.sin(z * 1.35)), 6);
      return r0 * (1.25 - 0.3 * v + 0.6 * Math.exp(-z / 3)) * (1 + 0.07 * ring);
    }, 12, function (u, v, p) {
      var z = p[2], ring = Math.pow(Math.max(0, Math.sin(z * 1.35)), 6), c = barkAt(A, z, defBark);
      if (z > A.trunkH * 0.9) c = defBark;
      return [L.shc(c, 0.9 - 0.22 * ring + 0.12 * L.vnoise(u * 9, z * 0.3, seed)), PALM, 0, 0, 0];
    });
    var T = tp[18];
    // capitel: el abultado verde bajo las pencas
    L.ellipsoid(G, 10, 8, [T[0], T[1], T[2] - 0.5], [r0 * 1.15, r0 * 1.15, r0 * 1.7], function (u, v, p) { return [L.shc(dry ? straw : L.mixc(green, [120, 110, 70], 0.45), 0.8 + 0.25 * v), BARK, 0, 0, 0]; });
    // racimos de dátiles
    if (!dry) for (var k = 0; k < 6; k++) {
      var ak = k * 2.4 + seed;
      L.ellipsoid(G, 6, 5, [T[0] + Math.cos(ak) * r0 * 1.3, T[1] + Math.sin(ak) * r0 * 1.3, T[2] - r0 * 1.6 - (k % 2) * 0.8], [0.9, 0.9, 1.4], function () { return [[176, 104, 40], FOL, 0, 0, 0]; });
    }
    // pencas de verdad: el raquis en arco y sus folíolos uno por uno (angostos, en V, más largos a media penca, cada cual caído y torcido a su modo)
    function frond(az, el, len, droop, cA, cB, cTip, wK) {
      var nv = 14, ca = Math.cos(az), sa = Math.sin(az), side = [-sa, ca, 0], pts = [], j2, tw = (rnd(az, 7) - 0.5) * 0.5;
      for (j2 = 0; j2 <= nv; j2++) { var s = j2 / nv, hx = Math.cos(el) * len * s, hz = Math.sin(el) * len * s - droop * len * s * s; pts.push([T[0] + ca * hx - sa * tw * len * s * s * 0.5, T[1] + sa * hx + ca * tw * len * s * s * 0.5, T[2] + hz]); }
      tube(G, L, pts, function (v) { return 0.42 * (1 - 0.8 * v) + 0.05; }, 4, function (u, v) { return [L.shc(L.mixc(cA, [186, 170, 100], 0.45), 0.9), FROND, 0, 0, 0]; });
      var nl = Math.round((far ? LF * 0.45 : LF) * (0.7 + 0.3 * wK)), sd = az * 3.1, i2;
      for (i2 = 0; i2 < nl; i2++) for (var e = -1; e < 2; e += 2) {
        var f0 = 0.10 + 0.90 * (i2 + 0.35 * e * 0.5 + 0.5) / nl, q = f0 * nv, a = Math.min(nv - 1, Math.floor(q)), k3 = q - a, p0 = pts[a], p1 = pts[a + 1], p = [L.mix(p0[0], p1[0], k3), L.mix(p0[1], p1[1], k3), L.mix(p0[2], p1[2], k3)];
        var tg = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], tl = Math.hypot(tg[0], tg[1], tg[2]) || 1; tg = [tg[0] / tl, tg[1] / tl, tg[2] / tl]; var nr = [side[1] * tg[2] - side[2] * tg[1], side[2] * tg[0] - side[0] * tg[2], side[0] * tg[1] - side[1] * tg[0]]; if (nr[2] < 0) nr = [-nr[0], -nr[1], -nr[2]];
        var r1 = rnd(sd + i2 * 1.7, e + 3), r2 = rnd(sd + i2 * 2.3, e + 9); if (r1 < (1 - wK) * 0.7) continue;
        var ll = len * 0.30 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.12 + f0 * 0.85)), 0.7) * (0.82 + 0.3 * r2), fw = 0.55 + 0.55 * f0 + (r1 - 0.5) * 0.3, dr = 0.30 + 0.35 * r2 + (dry ? 0.5 : 0), d = [side[0] * e + tg[0] * fw + nr[0] * 0.35, side[1] * e + tg[1] * fw + nr[1] * 0.35, tg[2] * fw + nr[2] * 0.35], dl = Math.hypot(d[0], d[1], d[2]); d = [d[0] / dl, d[1] / dl, d[2] / dl];
        var w = (0.34 + 0.10 * r1) * (far ? 1.9 : 1), m = [p[0] + d[0] * ll * 0.5, p[1] + d[1] * ll * 0.5, p[2] + d[2] * ll * 0.5 - ll * dr * 0.12], tp2 = [p[0] + d[0] * ll * 0.96, p[1] + d[1] * ll * 0.96, p[2] + d[2] * ll * 0.96 - ll * dr * 0.62], c = L.shc(L.mixc(cA, cB, f0 * 0.6 + 0.4 * r2), 0.78 + 0.4 * r1), nn = [nr[0] * 0.8 + side[0] * e * 0.5, nr[1] * 0.8 + side[1] * e * 0.5, nr[2] * 0.8 + 0.15], nz = Math.hypot(nn[0], nn[1], nn[2]) || 1, b0 = G.n; nn = [nn[0] / nz, nn[1] / nz, nn[2] / nz];
        G.vert(p, nn, L.shc(c, 0.72), FROND, 0, 0, 0); G.vert([m[0] + tg[0] * w, m[1] + tg[1] * w, m[2] + tg[2] * w], nn, c, FROND, 0, 0, 0); G.vert([m[0] - tg[0] * w, m[1] - tg[1] * w, m[2] - tg[2] * w], nn, L.shc(c, 0.9), FROND, 0, 0, 0); G.vert(tp2, nn, L.mixc(c, cTip, 0.55), FROND, 0, 0, 0);
        G.tri(b0, b0 + 1, b0 + 2); G.tri(b0 + 1, b0 + 3, b0 + 2);
      }
    }
    var nf = dry ? 12 : LF > 20 ? 24 : 17, len = R * 1.16;
    for (var f = 0; f < nf; f++) {
      var az = f * 2.39996 + seed, tier = f / nf;   // ángulo de oro: sin huecos
      var el = 1.15 - tier * 1.55 + (rnd(seed, 80 + f) - 0.5) * 0.25;
      frond(az, el, len * (0.85 + 0.25 * rnd(seed, 90 + f)) * (1 - 0.25 * Math.max(0, el - 0.6)), dry ? 1.1 : 0.75, L.mixc(gDeep, green, 0.5), green, gLight, dry ? 0.75 : 1);
    }
    // pencas secas colgando (la «falda»)
    var nd = dry ? 7 : 4;
    for (var g = 0; g < nd; g++) frond(g * 1.7 + seed * 0.5, -1.15 - rnd(seed, 100 + g) * 0.25, len * 0.55, 0.15, straw, L.shc(straw, 0.8), [120, 92, 60], 0.7);
    return G.done({ flora: 'palm' });
  }

  // de lejos (y en las sombras) el mismo árbol con un cuarto de las hojas, más grandes: agreste.js elige por distancia (gente3d.lod)
  var CACHE = {};
  function tree(I, k) {
    if (!I || !H()) return null;
    var key = (k || '') + '|' + I.w + 'x' + I.h + '|' + (I.d.length > 400 ? I.d[(I.d.length >> 1) & ~3] + ',' + I.d[(I.d.length >> 2) & ~3] : '');
    if (CACHE[key] !== undefined) return CACHE[key];
    var t0 = performance.now(), m = null;
    try {
      var A = analyze(I);
      if (A) {
        var seed = (I.w * 7 + I.h * 13) % 97 / 9.7;
        if (/palm/i.test(k || '')) { m = palm(A, seed, /seca/i.test(k || '')); m.lods = [m, m, palm(A, seed, /seca/i.test(k || ''), true)]; STATS.palms++; }
        else { m = broadleaf(A, seed); m.lods = [m, m, broadleaf(A, seed, true)]; STATS.trees++; }
      }
    } catch (e) { STATS.fails++; if (!tree.warned) { tree.warned = 1; console.warn('[ACHORADO] paisaje3d.tree', e); } m = null; }
    STATS.ms += performance.now() - t0;
    CACHE[key] = m;
    return m;
  }

  ACH.paisaje3d = {
    tree: tree, analyze: analyze,
    clear: function () { CACHE = {}; },
    stats: function () { var o = {}; for (var q in STATS) o[q] = STATS[q]; o.cached = Object.keys(CACHE).length; return o; }
  };
})();
