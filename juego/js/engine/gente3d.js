/* ACHORADO — js/engine/gente3d.js «Gente de verdad» — contrato juego/AGRESTE.md «Las personas»
 * Pedido (2026-12-24): «en primera persona los personajes no se ven realistas como en el juego del bosque». Las personas de humanos3d.js son
 * superficies por piezas (tubos, elipsoides): de cerca parecen maniquíes. Aquí cada persona se ESCULPE: un campo de distancias (cráneo, cejas,
 * pómulos, nariz, labios, párpados, orejas, músculos, dedos con falanges; aparte la ropa, con su holgura, pliegues, roturas, cuello y bastas) y
 * de ese campo se saca la malla (surface nets). Pelo y barba en mechones, dientes, uñas, sombra de contacto horneada en cada vértice.
 * Todo en código, sin archivos. Se arma en un Worker (la partida no se traba); mientras tanto se ve la persona de humanos3d.js.
 * Solo para el dibujo realista (agreste.js): primera persona, 3D y 2D realistas. Tres niveles de detalle: malla.lods = [cerca, medio, lejos].
 * Espacio: como humanos3d.js (+X adelante, +Y su derecha, +Z arriba, px de mundo), pero con los brazos ABIERTOS (rig.abd rad): el hombro y la axila
 * salen limpios; modelos3d.js (humanMats2) lo deshace. Vértice de 13 floats: x y z · nx ny nz · sangre, sombra (en vez de u v) · r g b · material · hueso
 * (malla.gen = 1 avisa al sombreador). Material 11 = ojo (u v = posición en el globo).
 * API: ACH.gente3d = { P, get(look, key) → { mesh, rig } o null (todavía no), make(look, nivel), lod(malla, distancia), warm(fn), sculpt(campo…), stats() } */
(function GENTE() {
  'use strict';
  var W = typeof window !== 'undefined' ? window : self, ACH = W.ACH = W.ACH || {};
  // celular (AGRESTE.md «Celular»): celdas más grandes (una cuarta parte menos de vértices), «cerca» solo de verdad cerca y dos Workers. Al Worker le llega por genteCel
  var CEL = !!window.genteCel; try { CEL = CEL || window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* Worker: sin matchMedia */ }
  var P = { on: 1, abd: 0.78, cells: CEL ? [1.5, 2.6, 4.2] : [1, 1.9, 3.1], near: CEL ? 80 : 120, mid: CEL ? 260 : 420 };
  var ST = { built: 0, near: 0, ms: 0, fails: 0, verts: 0, worker: 0 };
  function Hl() { return ACH.humanos3d && ACH.humanos3d.lib; }
  var M = { SKIN: 1, CLOTH: 2, HAIR: 3, LEATHER: 4, METAL: 5, GLOSS: 6, WET: 7, EYE: 11 };

  /* ---------------- campos de distancia ---------------- */
  function mn(a, b, k) { var h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / k * 0.25 : Math.min(a, b); }
  function mx(a, b, k) { return -mn(-a, -b, k); }
  function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
    x -= cx; y -= cy; z -= cz; var a = x / rx, b = y / ry, c = z / rz, k0 = Math.sqrt(a * a + b * b + c * c); if (k0 < 1e-5) return -Math.min(rx, ry, rz);
    a /= rx; b /= ry; c /= rz; return k0 * (k0 - 1) / Math.sqrt(a * a + b * b + c * c);
  }
  function sph(x, y, z, cx, cy, cz, r) { x -= cx; y -= cy; z -= cz; return Math.sqrt(x * x + y * y + z * z) - r; }
  function cap(x, y, z, ax, ay, az, bx, by, bz, ra, rb) {
    var px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz);
    h = h < 0 ? 0 : (h > 1 ? 1 : h); px -= dx * h; py -= dy * h; pz -= dz * h; return Math.sqrt(px * px + py * py + pz * pz) - (ra + (rb - ra) * h);
  }
  function cl(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function h1(x, y, z) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function ns(x, y, z) {
    var i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    var a = h1(i, j, k), b = h1(i, j + 1, k), c = h1(i, j, k + 1), d = h1(i, j + 1, k + 1); a += (h1(i + 1, j, k) - a) * u; b += (h1(i + 1, j + 1, k) - b) * u; c += (h1(i + 1, j, k + 1) - c) * u; d += (h1(i + 1, j + 1, k + 1) - d) * u;
    a += (b - a) * v; c += (d - c) * v; return a + (c - a) * w;
  }
  function rid(x, y, z) { var n = 1 - Math.abs(2 * ns(x, y, z) - 1); return n * n; }   // cresta: 0..1

  /* ---------------- del campo a la malla ---------------- */
  function Out() { this.v = []; this.i = []; this.n = 0; }
  Out.prototype.put = function (p, n, c, m, b1, b2, w, wet, ao) {
    var wq = Math.round(cl(w || 0, 0, 1) * 255); if (!wq) b2 = 0; if (wq === 255) { b1 = b2; b2 = 0; wq = 0; }
    this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], wet, ao, c[0] / 255, c[1] / 255, c[2] / 255, -m / 10, b1 + 16 * b2 + 256 * wq); return this.n++;
  };
  // f = campo, B = caja [x0,y0,z0,x1,y1,z1], h = celda, attr(p, n) → [color, material, b1, b2, w, sangre] o null (tapado: no se dibuja), slack = cuánto puede mentir el campo
  function net(O, f, B, h, attr, slack, tela) {
    var nx = Math.ceil((B[3] - B[0]) / h) + 1, ny = Math.ceil((B[4] - B[1]) / h) + 1, nz = Math.ceil((B[5] - B[2]) / h) + 1, F = new Float32Array(nx * ny * nz), i, j, k, a, b, c, d, lim = 4.6 * h + (slack || 0.012);
    for (k = 0; k < nz; k += 4) for (j = 0; j < ny; j += 4) for (i = 0; i < nx; i += 4) {
      d = f(B[0] + (i + 1.5) * h, B[1] + (j + 1.5) * h, B[2] + (k + 1.5) * h); var far = Math.abs(d) > lim;
      for (c = k; c < k + 4 && c < nz; c++) for (b = j; b < j + 4 && b < ny; b++) for (a = i; a < i + 4 && a < nx; a++) F[(c * ny + b) * nx + a] = far ? d : f(B[0] + a * h, B[1] + b * h, B[2] + c * h);
    }
    var id = new Int32Array(nx * ny * nz).fill(-1), e = h * 0.22, sx = 1, sy = nx, sz = nx * ny, E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float32Array(8), q;
    var VP = [], VN = [], VA = [];
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      var o = (k * ny + j) * nx + i, mask = 0; for (q = 0; q < 8; q++) { v8[q] = F[o + (q & 1) + ((q >> 1) & 1) * sy + (q >> 2) * sz]; if (v8[q] < 0) mask |= 1 << q; }
      if (mask === 0 || mask === 255) continue;
      var X = 0, Y = 0, Z = 0, n = 0;
      for (q = 0; q < 12; q++) { var s = E[q][0], t = E[q][1]; if (((mask >> s) & 1) === ((mask >> t) & 1)) continue; var u = v8[s] / (v8[s] - v8[t]); X += (s & 1) + ((t & 1) - (s & 1)) * u; Y += ((s >> 1) & 1) + (((t >> 1) & 1) - ((s >> 1) & 1)) * u; Z += (s >> 2) + ((t >> 2) - (s >> 2)) * u; n++; }
      X = B[0] + (i + X / n) * h; Y = B[1] + (j + Y / n) * h; Z = B[2] + (k + Z / n) * h;
      var gx, gy, gz, gl;
      for (q = 0; q < NP; q++) {
        gx = f(X + e, Y, Z) - f(X - e, Y, Z); gy = f(X, Y + e, Z) - f(X, Y - e, Z); gz = f(X, Y, Z + e) - f(X, Y, Z - e); gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= gl; gy /= gl; gz /= gl;
        if (q === 0) { d = cl(f(X, Y, Z), -h * 0.45, h * 0.45); X -= gx * d; Y -= gy * d; Z -= gz * d; }
      }
      id[o] = VP.length; var p = [X, Y, Z], nn = [gx, gy, gz]; VP.push(p); VN.push(nn); VA.push(attr(p, nn));
    }
    var map = new Int32Array(VP.length).fill(-1);
    function vert(r) { if (map[r] >= 0) return map[r]; var A = VA[r] || VA0, p = VP[r], n = VN[r]; return (map[r] = O.put(p, n, A[0], A[1], A[2], A[3], A[4], (A[5] || 0) + 2 * (tela || 0), ao(f, p, n) * (A[6] === undefined ? 1 : A[6]))); }
    var VA0 = [[60, 45, 38], 1, 0, 0, 0, 0], VIS = VA.map(function (a) { return !!a; });   // lo visible se decide antes de prestar datos: si no, la piel se derramaba por debajo de la ropa con el hueso de otro (láminas colgando del cuello)
    function quad(a, b, c, d, fl) {
      if (a < 0 || b < 0 || c < 0 || d < 0 || !(VIS[a] || VIS[b] || VIS[c] || VIS[d])) return;
      [a, b, c, d].forEach(function (r) { if (!VA[r]) VA[r] = VIS[a] ? VA[a] : VIS[b] ? VA[b] : VIS[c] ? VA[c] : VA[d]; });
      a = vert(a); b = vert(b); c = vert(c); d = vert(d); if (fl) O.i.push(a, b, c, a, c, d); else O.i.push(a, c, b, a, d, c);
    }
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) {
      var g = (k * ny + j) * nx + i, neg = F[g] < 0;
      if (neg !== (F[g + sx] < 0)) quad(id[g - sy - sz], id[g - sz], id[g], id[g - sy], neg);
      if (neg !== (F[g + sy] < 0)) quad(id[g - sz - sx], id[g - sx], id[g], id[g - sz], neg);
      if (neg !== (F[g + sz] < 0)) quad(id[g - sx - sy], id[g - sy], id[g], id[g - sx], neg);
    }
  }
  var AOF = null;   // el cuerpo entero, para la sombra de contacto
  var NP = 2, AOK = 1;   // escala de la sombra de contacto (1 = metros)
  function ao(f, p, n) {
    var F = AOF || f, a = 0, d, x = p[0], y = p[1], z = p[2];
    d = 0.007 * AOK; a += 0.42 * cl(1 - f(x + n[0] * d, y + n[1] * d, z + n[2] * d) / d, 0, 1);
    d = 0.022 * AOK; a += 0.34 * cl(1 - Math.min(f(x + n[0] * d, y + n[1] * d, z + n[2] * d), F(x + n[0] * d, y + n[1] * d, z + n[2] * d) + 0.004 * AOK) / d, 0, 1);
    d = 0.065 * AOK; a += 0.42 * cl(1 - F(x + n[0] * d, y + n[1] * d, z + n[2] * d) / d, 0, 1);
    return cl(1 - a, 0.08, 1);
  }

  /* ================= LA PERSONA ================= */
  function make(L, lod) {
    NP = lod ? 1 : 2; var H = ACH.humanos3d, lib = Hl(), shc = lib.shc, mixc = lib.mixc, Lk = {}, kk; for (kk in L) Lk[kk] = L[kk]; Lk.hk = 1.0;
    var d = H.dims(Lk), pal = lib.palette(L), O = new Out(), hs = P.cells[lod], sd0 = (Math.floor((L.seed || 1) * 7.13) ^ hash(L.key || '')) >>> 0;
    function R(i) { return h1(sd0 & 0xffff, i, sd0 >>> 16); }
    function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; }
    var zom = !!L.rot || L.eyes === 'zombie' || L.eyes === 'blind', fem = !!L.fem, kid = d.kid, wK = d.wK, tK = d.tK, hz = d.hip, kz = d.knee, az = d.ankle, lk = d.limbK / 1.1 * (zom ? 0.94 : 1) * (fem ? 0.93 : 1) * (1 - kid * 0.12);
    var Z = function (z) { return hz + (z - 0.92) * tK; }, hk = d.hk, ch = d.chin, ab = P.abd, sa = Math.sin(ab), ca = Math.cos(ab), ua = d.ua, fa = d.fa, wl = ua + fa, shY = d.shY, shZ = d.shZ, deco = L.deco || '';
    var gaunt = zom ? 0.55 + 0.45 * R(1) : (L.thin ? 0.45 : 0.08), fat = L.fat ? 1 : 0;

    /* ---- cabeza (metros desde la barbilla; x adelante) ---- */
    var jw = (fem ? 0.86 : 1) * (0.95 + 0.11 * R(2)) * (1 + 0.1 * fat), nl = (0.90 + 0.28 * R(3)) * (fem ? 0.86 : 1), nw = (0.92 + 0.24 * R(4)) * (fem ? 0.86 : 1), br = fem ? -0.6 : 0.6 + 0.6 * R(5), ckb = 0.9 + 0.25 * R(6), fcz = 0.004 * (R(7) - 0.5);
    var mo = L.mouth === 'wide' ? 0.018 : (L.mouth === 'slack' || zom ? 0.006 + 0.010 * R(8) : 0.0055), ex = 0.0325, ez = 0.129, exx = 0.0725, er = 0.0122, lidU = zom ? 0.0052 - 0.0025 * R(9) : 0.0050 + (fem ? 0.0006 : 0), lidD = -0.0046 - (zom ? 0.0008 : 0), asym = zom ? (R(10) - 0.5) * 0.010 : 0;
    function face(x, y, z) {   // sin orejas ni cuello
      var ay = Math.abs(y), jz = z + mo * 1.5 * ss(0.085, 0.045, z) * ss(-0.03, 0.05, x), f;
      f = ell(x, y, z, -0.014, 0, 0.150, 0.099, 0.0765, 0.083);
      f = mn(f, ell(x, y, z, 0.026, 0, 0.165, 0.066, 0.063, 0.056), 0.03);
      f = mn(f, ell(x, ay, z, 0.028, 0, 0.088, 0.058, 0.055 * jw, 0.070), 0.03);
      f = mn(f, cap(x, ay, jz, 0.069, zom ? 0.010 : fem ? 0.013 : 0.018, zom ? 0.017 : 0.0160, 0.006, 0.050 * jw, 0.038, 0.0155, 0.0165), 0.026);   // la quijada
      if (!zom) f = mn(f, cap(x, ay, jz, 0.064, 0.020, 0.0165, 0.028, 0.0430 * jw, 0.0250, 0.0150, 0.0155), 0.030);   // y su curva, de la barbilla al ángulo
      f = mn(f, cap(x, ay, z, 0.006, 0.050 * jw, 0.038, -0.004, 0.060, 0.105, 0.0165, 0.016), 0.03);
      f = mn(f, ell(x, ay, jz, 0.074, 0.006, 0.0145, 0.0155, 0.017 * jw, 0.0145), zom ? 0.016 : 0.030);   // mentón: en los vivos se funde con la quijada
      f = mn(f, cap(x, ay, z, 0.0815, 0.010, 0.1505, 0.0625, 0.050, 0.1500, 0.0085 + 0.0022 * br, 0.0085), 0.020);   // cejas (hueso)
      f = mn(f, ell(x, ay, z, 0.0545, 0.0475 * ckb, 0.1035, 0.0235, 0.0195, 0.0145), 0.024);   // pómulos
      f = mn(f, ell(x, ay, jz, 0.0640, 0.0, 0.0600, 0.0265, 0.0300, 0.0290), 0.022);   // la boca, el bulto de los dientes
      if (!zom && !L.thin) f = mn(f, ell(x, ay, z, 0.044, 0.036, 0.062, 0.026, 0.023, 0.034), 0.034);   // el cachete, entre el pómulo y la quijada
      if (fat || kid > 0.2 || fem) f = mn(f, ell(x, ay, z, 0.050, 0.040, 0.066, 0.026, 0.022, 0.026), 0.03);
      f = mx(f, -ell(x, ay, z, 0.0935, 0.0335, 0.1300, 0.0175 + 0.004 * gaunt, 0.0195, 0.0140 + 0.002 * gaunt), 0.018);   // cuencas
      if (gaunt > 0.1) { f = mx(f, -ell(x, ay, z, 0.0600, 0.0660, 0.0740, 0.022, 0.0150 + 0.008 * gaunt, 0.026), 0.024); f = mx(f, -ell(x, ay, z, 0.028, 0.0870, 0.156, 0.03, 0.0125 + 0.005 * gaunt, 0.022), 0.02); }   // cachetes y sienes hundidos
      // nariz
      var nx = 0.0265 * nl, nz = 0.0935 + fcz;
      f = mn(f, cap(x, y, z, 0.0790, 0, 0.1430, 0.0835 + nx * 0.80, 0, nz + 0.006, 0.0062, 0.0078 * nw), 0.0125);
      f = mn(f, sph(x, y, z, 0.0815 + nx, 0, nz, 0.0098 * nw), 0.008);
      f = mn(f, ell(x, ay, z, 0.0850 + nx * 0.42, 0.0118 * nw, nz - 0.0030, 0.0112, 0.0068, 0.0072), 0.006);
      f = mx(f, -ell(x, ay, z, 0.0860 + nx * 0.62, 0.0068 * nw, nz - 0.0105, 0.0062, 0.0033, 0.0050), 0.003);
      // surco de la nariz a la boca
      var sv = zom || L.old ? 0 : 0.0042; f = mx(f, -cap(x, ay, z, 0.0905 + sv, 0.0180, 0.0900, 0.0835 + sv, 0.0300, 0.0610, 0.0018 + 0.0018 * gaunt, 0.0014), 0.010);
      // labios
      var lx = x + ay * ay * 9.0, lf = fem ? 1.15 : (zom ? 0.85 : 1);
      f = mn(f, cap(lx, ay, z, 0.0895, 0.0045, 0.0665, 0.0890, 0.0225, 0.0622, 0.0052 * lf, 0.0022), 0.007);
      f = mn(f, cap(lx, ay, jz, 0.0890, 0.0, 0.0545, 0.0885, 0.0210, 0.0590, 0.0060 * lf, 0.0022), 0.007);
      f = mx(f, -ell(lx, ay, z, 0.0960, 0, 0.0608 - mo * 0.75, 0.0230, (zom ? 0.0235 : 0.0222) - mo * 0.35, 0.0012 + mo * 0.82), 0.0035);
      f = mx(f, -ell(x, y, z, 0.0955, 0, 0.0745, 0.0045, 0.0030, 0.0060), 0.005);   // el surquito del labio
      return f;
    }
    // la quijada (hueso 11, modelos3d.js jawMat): cuánto sigue cada punto a la mandíbula. Entre los labios el corte es seco; hacia el cachete y la garganta, de a pocos
    function jawW(x, y, z) {
      var ay = Math.abs(y), c = mix(0.0820, 0.0600 - mo * 0.75, ss(0.0, 0.085, x)), w = mix(0.0022, 0.020, zom ? ss(0.019, 0.042, ay) : ss(0.0165, 0.0290, ay)) + 0.016 * ss(0.066, 0.030, x);
      return ss(c + w, c - w, z) * ss(-0.014, 0.004, z) * ss(-0.012, 0.030, x);
    }
    // las cejas (hueso 15): suben y bajan con la piel de la frente que tienen encima
    function cejaW(x, y, z) { var ay = Math.abs(y); return ss(0.1395, 0.1470, z) * ss(0.1720, 0.1560, z) * ss(0.045, 0.060, x + ay * 0.35) * ss(0.064, 0.050, ay); }
    function eyes(x, y, z, f) {   // párpados: una cáscara alrededor del globo, abierta entre los dos
      var ay = Math.abs(y), zz = z - ez - (y > 0 ? asym * 0.3 : 0), e = sph(x, ay, zz, exx, ex, 0, er + 0.0024), oy = ay - ex, sl = oy * 0.10;
      f = mn(f, e, 0.0065);
      f = mx(f, -cap(x, ay, zz, exx - 0.002, ex - 0.0142, 0.0004, exx - 0.004, ex + 0.0150, 0.0014, 0.0022, 0.0022), 0.003);
      var op = Math.max(zz - (lidU - oy * oy * 26 + sl), (lidD + oy * oy * 20 + sl) - zz, exx + 0.002 - x, Math.abs(oy) - 0.0150);
      f = mx(f, -op, 0.0014);
      f = mx(f, -cap(x, ay, zz, exx + 0.013, ex - 0.014, 0.0090, exx + 0.008, ex + 0.016, 0.0082, 0.0008, 0.0008), 0.0045);   // pliegue del párpado
      if (zom || L.old) f = mx(f, -cap(x, ay, zz, exx + 0.0125, ex - 0.013, -0.0090, exx + 0.007, ex + 0.014, -0.0110, 0.0012, 0.0010), 0.007);   // ojeras
      return f;
    }
    function ears(x, y, z, f) {
      var ay = Math.abs(y); if (ay < 0.05 || Math.abs(x + 0.01) > 0.05) return f;
      var ax = x + 0.012 - (z - 0.118) * -0.14, az2 = z - 0.119, oy = ay - 0.0725 + ax * 0.42, r = Math.sqrt(ax * ax / 0.40 + az2 * az2), th = Math.sqrt(oy * oy + (r - 0.0265) * (r - 0.0265)) - 0.0042;
      f = mn(f, Math.max(Math.abs(oy + 0.003) - 0.0028, r - 0.027), 0.006); f = mn(f, th, 0.003);
      f = mn(f, ell(ax, oy, az2, 0.004, 0, -0.026, 0.0072, 0.0045, 0.0095), 0.005);
      f = mn(f, sph(ax, oy, az2, 0.013, 0.000, -0.002, 0.0052), 0.004);
      return mx(f, -ell(ax, oy, az2, 0.003, 0.006, -0.004, 0.0075, 0.0075, 0.0115), 0.004);
    }
    var hx0 = 0.014, tilt = 0;
    function neckF(x, y, z) {   // metros del cuerpo
      var ay = Math.abs(y), nr = (fem ? 0.046 : 0.054) * (1 - 0.13 * gaunt + 0.16 * fat) * (1 - kid * 0.2), f = cap(x, y, z, -0.030, 0, Z(1.44), -0.012, 0, ch + 0.06 * hk, nr * 1.10, nr);
      f = mn(f, cap(x, ay, z, 0.036, 0.014, Z(1.452), -0.022, 0.052, ch + 0.075 * hk, 0.0085, 0.0115), 0.016);   // los tendones del cuello
      if (!fem && !kid) f = mn(f, sph(x, y, z, 0.041 - 0.004 * gaunt, 0, ch - 0.032, 0.0095), 0.014);
      return f;
    }
    function headF(x, y, z) { var lx = x / hk - hx0, ly = y / hk, lz = (z - ch) / hk, f = face(lx, ly, lz); f = eyes(lx, ly, lz, f); f = ears(lx, ly, lz, f) * hk; return mn(f, neckF(x, y, z), 0.022); }
    function headLo(x, y, z) { var lx = x / hk - hx0, ly = y / hk, lz = (z - ch) / hk; return Math.min(face(lx, ly, lz) * hk, neckF(x, y, z)); }

    /* ---- cuerpo ---- */
    var rib = 1 + 0.02 * fat, bel = d.belly, leg = d.legY;
    function trunk(x, y, z) {
      var ay = Math.abs(y), f = ell(x, y, z, -0.008, 0, Z(1.27), 0.106 * rib, (fem ? 0.134 : 0.147) * wK, 0.180 * tK);
      f = mn(f, ell(x, y, z, -0.016, 0, Z(1.395), 0.078, (fem ? 0.150 : 0.164) * wK, 0.062 * tK), 0.05);
      f = mn(f, ell(x, y, z, 0.0, 0, Z(1.09), 0.088 - 0.008 * gaunt, (fem ? 0.112 : 0.123) * wK, 0.125 * tK), 0.06);
      f = mn(f, ell(x, y, z, -0.006, 0, Z(0.945), 0.098, (fem ? 0.166 : 0.152) * wK, 0.092 * tK), 0.06);
      f = mn(f, ell(x, ay, z, -0.052, 0.068, Z(0.895), 0.066, 0.074 * wK, 0.080), 0.04);
      if (bel) f = mn(f, ell(x, y, z, 0.020 + bel * 0.8, 0, Z(1.075), 0.085 + bel * 0.5, 0.125 * wK, 0.125 * tK), 0.06);
      if (fem && !kid) f = mn(f, ell(x, ay, z, 0.073, 0.066, Z(1.275), 0.047, 0.056, 0.054), 0.035);
      else f = mn(f, ell(x, ay, z, 0.062, 0.070, Z(1.325), 0.036, 0.072 * wK, 0.050), 0.035);
      f = mn(f, cap(x, ay, z, -0.034, 0.030, Z(1.490), -0.020, 0.150 * wK, Z(1.432), 0.030, 0.034), 0.045);   // trapecio
      if (d.hunch) f = mn(f, ell(x, y, z, -0.070, 0, Z(1.36), 0.075, 0.13 * wK, 0.12), 0.06);
      return f;
    }
    function trunkSkin(x, y, z) {
      var f = trunk(x, y, z), ay = Math.abs(y);
      f = mn(f, cap(x, ay, z, 0.040, 0.018, Z(1.452), 0.000, 0.150 * wK, Z(1.462), 0.0085, 0.0090), 0.016);   // clavículas
      if (!fem) f = mx(f, -cap(x, y, z, 0.112, 0, Z(1.40), 0.108, 0, Z(1.18), 0.003, 0.004), 0.025);
      if (gaunt > 0.3 && z > Z(1.13) && z < Z(1.36) && x > -0.09) f += 0.0030 * gaunt * Math.sin((z - ay * 0.35) * 230) * ss(0.02, 0.07, ay);   // costillas
      return f;
    }
    var AL = [0, 0, 0];
    function armL(x, y, z) { var ay = Math.abs(y) - shY, dz = z - shZ; AL[0] = ay * sa - dz * ca; AL[1] = ay * ca + dz * sa; }   // l = a lo largo, o = hacia afuera
    function armF(x, l, o) {   // brazo de piel, hasta la muñeca
      var f = cap(x, l, o, -0.004, 0.010, 0, 0, ua, 0, 0.049 * lk, 0.036 * lk);
      f = mn(f, ell(x, l, o, -0.004, 0.022, 0.012, 0.052 * lk, 0.072, 0.046 * lk), 0.03);   // deltoide
      f = mn(f, ell(x, l, o, 0.016, ua * 0.56, -0.004, 0.032 * lk, 0.085, 0.031 * lk), 0.03);   // bíceps
      f = mn(f, ell(x, l, o, -0.018, ua * 0.52, 0.004, 0.030 * lk, 0.095, 0.032 * lk), 0.03);
      f = mn(f, cap(x, l, o, 0, ua, 0, 0, wl - 0.01, 0, 0.037 * lk, 0.0235 * lk), 0.03);
      f = mn(f, ell(x, l, o, 0.006, ua + fa * 0.27, 0.006, 0.040 * lk, 0.080, 0.036 * lk), 0.03);
      f = mn(f, sph(x, l, o, -0.030 * lk, ua + 0.004, 0.002, 0.0135), 0.02);   // el codo
      return mn(f, ell(x, l, o, 0, wl - 0.004, 0, 0.0285 * lk, 0.030, 0.0205 * lk), 0.02);
    }
    function legF(x, ay, z) {
      var T = hz - kz, S = kz - az, y = ay - leg, f = cap(x, y, z, 0.0, 0.000, hz - 0.02, 0.004, -0.006, kz, 0.082 * lk, 0.052 * lk);
      f = mn(f, ell(x, y, z, 0.022, 0.002, hz - T * 0.45, 0.058 * lk, 0.066 * lk, T * 0.44), 0.04);
      f = mn(f, ell(x, y, z, 0.034, -0.006, kz + 0.006, 0.026, 0.030, 0.034), 0.025);
      f = mn(f, cap(x, y, z, 0.002, -0.006, kz, -0.012, -0.008, az, 0.046 * lk, 0.030 * lk), 0.03);
      f = mn(f, ell(x, y, z, -0.026, -0.004, kz - S * 0.30, 0.041 * lk, 0.049 * lk, S * 0.27), 0.03);
      return mn(f, ell(x, Math.abs(y + 0.008), z, -0.010, 0.026, az + 0.004, 0.013, 0.011, 0.014), 0.014);   // tobillos
    }
    function bodyF(x, y, z) { var f = trunkSkin(x, y, z), ay = Math.abs(y); armL(x, y, z); f = mn(f, armF(x, AL[0], AL[1]), 0.034); return mn(f, legF(x, ay, z), 0.03); }

    /* ---- manos ---- */
    var rho = zom ? 0.95 : 0.45, cr = Math.cos(rho), sr = Math.sin(rho), hsz = d.hand / 0.18 * (fem ? 0.92 : 1), FG = [], sprd = zom ? 1.7 : 1.0;
    [[0.030, 0.087, 0.042, 0.026, 0.021], [0.010, 0.091, 0.046, 0.029, 0.022], [-0.0105, 0.087, 0.043, 0.027, 0.021], [-0.0300, 0.077, 0.034, 0.021, 0.019]].forEach(function (q, i) {
      var c1 = zom ? 0.10 + 0.25 * R(20 + i) : 0.28 + 0.07 * i, c2 = zom ? 0.55 + 0.45 * R(24 + i) : 0.42 + 0.05 * i, c3 = c2 * 0.65, w = q[0], h = q[1], n = 0, a = c1, sw = w * sprd * 2.4, pt = [[w, h, n]];
      for (var k = 0; k < 3; k++) { var ln = q[2 + k]; w += sw * ln * 1.0; h += Math.cos(a) * ln; n += Math.sin(a) * ln; pt.push([w, h, n]); a += k ? c3 : c2; }
      FG.push(pt);
    });
    var TH = [[0.016, 0.018, 0.006], [0.043, 0.050, 0.016], [0.053, 0.080, 0.024], [0.056, 0.103, 0.036]];
    function handL(w, h, n) {
      var f = 1, i, p, r;
      for (i = 0; i < 4; i++) f = mn(f, cap(w, h, n * 1.05, FG[i][0][0] * 0.55, 0.004, -0.001, FG[i][0][0], FG[i][0][1], 0, 0.0135, 0.0112), 0.012);
      f = mn(f, ell(w, h, n, 0.026, 0.042, 0.010, 0.017, 0.033, 0.0145), 0.014); f = mn(f, ell(w, h, n, -0.024, 0.045, 0.008, 0.012, 0.034, 0.0125), 0.014);
      f = mx(f, -ell(w, h, n, 0.0, 0.056, 0.021, 0.015, 0.026, 0.0075), 0.012);
      for (i = 0; i < 4; i++) {
        p = FG[i]; r = [0.0098, 0.0102, 0.0096, 0.0084][i]; var g = cap(w, h, n, p[0][0], p[0][1], p[0][2], p[1][0], p[1][1], p[1][2], r, r * 0.90);
        g = mn(g, cap(w, h, n, p[1][0], p[1][1], p[1][2], p[2][0], p[2][1], p[2][2], r * 0.93, r * 0.82), 0.003); g = mn(g, cap(w, h, n, p[2][0], p[2][1], p[2][2], p[3][0], p[3][1], p[3][2], r * 0.84, r * 0.66), 0.003);
        f = mn(f, g, 0.0042);
      }
      f = mn(f, cap(w, h, n, TH[0][0], TH[0][1], TH[0][2], TH[1][0], TH[1][1], TH[1][2], 0.0150, 0.0125), 0.012);
      var t = cap(w, h, n, TH[1][0], TH[1][1], TH[1][2], TH[2][0], TH[2][1], TH[2][2], 0.0118, 0.0106); t = mn(t, cap(w, h, n, TH[2][0], TH[2][1], TH[2][2], TH[3][0], TH[3][1], TH[3][2], 0.0108, 0.0080), 0.004);
      return mn(f, t, 0.008);
    }
    function handF(x, y, z) { armL(x, y, z); var l = AL[0], o = AL[1], h = (l - wl) / hsz, w = (x * cr - o * sr) / hsz, n = -(o * cr + x * sr) / hsz; return mn(handL(w, h, n) * hsz, ell(x, l, o, 0, wl - 0.022, 0, 0.0285 * lk, 0.045, 0.0205 * lk), 0.014); }

    /* ---- ropa ---- */
    var jacket = /casaca|jacket|terno|chaleco/.test(deco), thick = jacket ? 0.024 : 0.013, loose = (L.slv === 'long' ? 0.0 : 0.003), tuck = deco === 'terno' && 0;
    var slv = L.slv === 'none' ? -1 : L.slv === 'short' ? ua * 0.56 : (L.slv === 'mid' ? ua + 0.05 : wl - 0.012), hem = Z(L.skirt ? 1.0 : (deco === 'terno' ? 0.84 : jacket ? 0.90 : 0.885)), torn = zom ? 0.4 + 0.6 * R(11) : 0, S1 = R(12) * 50, vest = L.slv === 'none';
    var waistZ = Z(1.03), pantH = L.skirt ? hz + 1 : (L.legs === 'short' ? kz + 0.045 : (L.legs === 'capri' ? kz - 0.16 : az - 0.028));
    function open(x, y, z) { return jacket ? ss(0.03, 0.06, x) * ss(0.050, 0.036, Math.abs(y)) : 0; }
    function shirtF(x, y, z) {
      var ay = Math.abs(y), f = trunk(x, y, z) - thick, zt = z - Z(1.2), l, o;
      f = mn(f, ell(x, y, z, 0.002 + bel * 0.4, 0, Z(1.03), 0.112 + bel * 0.6, (fem ? 0.156 : 0.158) * wK, 0.30 * tK) - thick * 0.4, 0.06);
      armL(x, y, z); l = AL[0]; o = AL[1];
      if (!vest) {
        var g = cap(x, l, o, -0.002, 0.0, 0.0, 0, ua, 0, (0.058 + thick * 0.45) * lk, (0.047 + thick * 0.4 + loose) * lk);
        if (L.slv !== 'short') { g = mn(g, cap(x, l, o, 0, ua, 0, 0, wl, 0, (0.048 + thick * 0.4) * lk, (0.034 + thick * 0.4) * lk), 0.03); }
        var el = Math.exp(-(l - ua) * (l - ua) / 0.006), cu = L.slv === 'short' ? 0 : Math.exp(-(l - slv) * (l - slv) / 0.004);
        g -= (0.0025 + 0.0085 * el + 0.007 * cu) * (rid(l * 34 + o * 14 + S1, x * 13, o * 13 + (y > 0 ? 5 : 0)) - 0.25) + 0.004 * (rid(x * 26, l * 6 + S1, o * 26) - 0.3) * ss(0.04, 0.1, l);
        f = mn(f, g, 0.048);
      }
      // pliegues: tirones en diagonal desde la axila, horizontales en la cintura, caída vertical abajo
      var lo = ss(Z(1.22), Z(0.98), z), tw = rid(x * 9 + S1, y * 9 + z * 5, z * 24 + ay * 15 + x * 5), vt = rid(x * 20 + z * 4, y * 20 + S1, z * 3.4);
      f -= (jacket ? 0.7 : 1) * ((0.0035 + 0.0085 * lo) * (tw - 0.28) + 0.0075 * lo * (vt - 0.3) + 0.0055 * ss(Z(1.24), Z(1.34), z) * ss(0.06, 0.12, ay) * (rid(x * 13, ay * 30 - z * 34 + S1, 3) - 0.3));
      if (jacket) f += 0.013 * open(x, y, z);
      f = mx(f, (hem + 0.008 * Math.sin(y * 17 + S1) + torn * 0.075 * (ns(x * 13 + S1, y * 13, 2) - 0.45)) - z, 0.006);
      if (!vest) f = mx(f, Math.min(l - slv - torn * 0.05 * (ns(x * 30, o * 30, S1 + (y > 0 ? 9 : 0)) - 0.6), o + 0.095), 0.005);
      else f = mx(f, -(cap(x, ay, z, -0.01, shY * 0.99, Z(1.40), 0, shY * 1.3, Z(1.36), 0.062, 0.09)), 0.008);
      // escote
      f = mx(f, -(ell(x, y, z, vest ? 0.05 : 0.014, 0, Z(vest ? 1.50 : 1.525), vest ? 0.105 : 0.082, vest ? 0.088 : 0.079, vest ? 0.10 : 0.062)), 0.006);
      if (!vest) {   // el cuello de la prenda
        var pr = Math.sqrt((x + 0.004) * (x + 0.004) * 0.92 + y * y), nk = jacket || L.trim || L.stripes2 || (sd0 & 3) === 0 ? 0.015 : 0.006, cz = Z(1.487) - 0.30 * x + (nk > 0.01 ? 0.008 : 0);
        f = mn(f, Math.max(Math.abs(pr - 0.074 - (z - cz) * -0.25) - 0.0042, Math.abs(z - cz) - nk), 0.007);
      }
      if (torn > 0.72) { var hr = ns(x * 23 + S1, y * 23, z * 27) + 0.10 * ns(x * 60, y * 60, z * 60); f = Math.max(f, (hr - 0.93) * 0.055); }   // huecos
      return f;
    }
    function pantsF(x, y, z) {
      var ay = Math.abs(y), yy = ay - leg, T = hz - kz, f = mn(ell(x, y, z, -0.005, 0, Z(0.955), 0.106, (fem ? 0.172 : 0.160) * wK, 0.115 * tK), ell(x, ay, z, -0.050, 0.068, Z(0.895), 0.074, 0.082 * wK, 0.086), 0.05), g;
      if (bel) f = mn(f, ell(x, y, z, 0.02 + bel * 0.5, 0, Z(1.0), 0.09 + bel * 0.5, 0.13 * wK, 0.08), 0.05);
      if (L.legs === 'short') g = cap(x, yy, z, 0, 0.004, hz - 0.02, 0.006, 0.004, kz, 0.096 * lk, 0.088 * lk);
      else { g = cap(x, yy, z, 0, 0.002, hz - 0.02, 0.004, -0.002, kz, 0.092 * lk, 0.068 * lk); g = mn(g, cap(x, yy, z, 0.004, -0.002, kz, -0.012, -0.002, az - 0.04, 0.066 * lk, 0.059 * lk), 0.04); }
      var kn = Math.exp(-(z - kz) * (z - kz) / 0.010), bt = L.legs === 'short' ? 0 : ss(az + 0.17, az, z), sw = y > 0 ? 7.7 : 0;
      g -= (0.0035 + 0.0085 * kn + 0.011 * bt) * (rid(x * 11 + sw, yy * 11 + S1, z * 27 + x * 9 * (1 - bt)) - 0.28) + 0.006 * (rid(x * 17 + S1, yy * 17 + sw, z * 4.5) - 0.3) * (1 - bt);
      g -= 0.010 * ss(hz - 0.17, hz - 0.04, z) * ss(0.0, 0.05, x) * (rid(x * 5 + sw, yy * 16 + z * 22 + S1, 1.5) - 0.3);   // tirones de la ingle
      f = mn(f, g, 0.045);
      if (ay < 0.05) f = mx(f, -(Math.max(ay - 0.004, z - (hz - 0.085))), 0.02);
      f = mx(f, z - waistZ, 0.006); if (L.belt !== 0 && z > waistZ - 0.045) f -= 0.004 * ss(waistZ - 0.040, waistZ - 0.034, z);
      f = mx(f, pantH + (zom ? torn * 0.10 * (ns(x * 22 + sw, y * 22, S1) - 0.55) : 0) - z, 0.005);
      if (torn > 0.5) { var kn2 = ns(x * 13 + S1 + sw, y * 13, z * 17 + 4) + 0.10 * ns(x * 60, y * 60, z * 60); f = Math.max(f, (kn2 - (0.95 - 0.20 * kn * ss(0, 0.04, x))) * 0.10); }
      return f;
    }
    var bare = !!(L.sandal || L.sandals), fy = leg - 0.010, tO = 0.10;
    function footL(x, ay, z) { var y = ay - fy, c = Math.cos(tO), s = Math.sin(tO), X = x * c + y * s, Y = y * c - x * s; FL[0] = X; FL[1] = Y; return z; }
    var FL = [0, 0];
    function shoeF(x, y, z) {
      footL(x, Math.abs(y), z); var X = FL[0], Y = FL[1], f = ell(X, Y, z, -0.030, 0, 0.050, 0.047, 0.037, 0.056);
      f = mn(f, cap(X, Y * 0.86, z, -0.010, 0, 0.052, 0.110, 0.002, 0.030, 0.042, 0.030), 0.03); f = mn(f, ell(X, Y, z, 0.128, 0.004, 0.027, 0.052, 0.0425, 0.030), 0.025);
      f = mn(f, cap(X, Y, z, -0.016, 0, 0.055, -0.020, 0, 0.098, 0.041, 0.038), 0.02);
      f = mn(f, cap(X, Y, z, 0.022, 0, 0.082, 0.085, 0, 0.056, 0.0115, 0.0125), 0.012);   // la lengua y los pasadores
      var so = Math.max(ell(X, Y, 0, 0.052, 0.002, 0, 0.134, 0.0465 - 0.004 * ss(0.03, -0.02, X), 1), Math.abs(z - 0.0125) - 0.0125); f = mn(f, so, 0.004);
      f = Math.max(f, z - 0.112); return Math.max(f, 0.001 - z);
    }
    function footF(x, y, z) {   // pie descalzo (o en sandalia)
      footL(x, Math.abs(y), z); var X = FL[0], Y = FL[1], f = ell(X, Y, z, -0.034, 0, 0.038, 0.034, 0.030, 0.036), i;
      f = mn(f, cap(X, Y, z, -0.014, 0, 0.085, 0.085, -0.008, 0.030, 0.031, 0.022), 0.03); f = mn(f, cap(X, Y, z, -0.02, 0.012, 0.022, 0.105, 0.020, 0.018, 0.020, 0.017), 0.025);
      f = mn(f, cap(X, Y, z, -0.014, 0, 0.09, -0.014, -0.002, 0.14, 0.031, 0.031), 0.03);
      for (i = 0; i < 5; i++) f = mn(f, cap(X, Y, z, 0.105 - i * 0.008, -0.022 + i * 0.0145, 0.018, 0.150 - i * 0.0095 - (i ? 0 : -0.004), -0.026 + i * 0.0155, 0.011, i ? 0.0092 : 0.0125, i ? 0.0075 : 0.0115), 0.006);
      return Math.max(f, 0.003 - z);
    }
    function soleF(x, y, z) {
      footL(x, Math.abs(y), z); var X = FL[0], Y = FL[1], f = Math.max(ell(X, Y, 0, 0.056, 0.002, 0, 0.128, 0.048 - 0.006 * ss(0.03, -0.02, X), 1), Math.abs(z - 0.006) - 0.007), ft = footF(x, y, z) - 0.0045;
      return Math.min(f, Math.max(ft, Math.min(Math.abs(X - 0.075 - Y * 0.25) - 0.018, Math.max(Math.abs(X - 0.005) - 0.011, 0.03 - z)), -z + 0.004));
    }
    var hasShirt = true, hasPants = !L.skirt, longP = hasPants && L.legs !== 'short' && L.legs !== 'capri';

    /* ---- telas: el dibujo lo hace el sombreador por píxel (agreste.js, «telas»); aquí solo cuál. Viaja en la sangre: u = sangre + 2 × tela ----
       0 jersey · 1 mezclilla · 2 floreada · 3 camisa con botones · 4 buzo con cierre · 5 a cuadros · 6 tejido a palito · 7 paño */
    var rT = R(40), plain = !deco || /^(short|enfermera|cocinero|normal|liso)$/.test(deco), tela = L.stripes2 || deco === 'stripes' || deco === 'vstripe' || deco === 'seleccion' || deco === 'logo' || deco === 'overol' ? 0 :
      deco === 'floreada' ? 2 : deco === 'buzo' ? 4 : deco === 'terno' || deco === 'casaca' || deco === 'jacket' ? 7 : deco === 'cocinero' || deco === 'enfermera' ? 3 : vest || fem && rT < 0.35 ? 0 : (plain || !fem) ? (rT < 0.30 ? 5 : rT < 0.58 ? 3 : rT < 0.78 ? 6 : 0) : 0;
    if (deco === 'terno') tela = 8 + cl(Math.round((d.neck * d.s - 22.5) / 1.4), 0, 3);   // 8…11: terno; el número dice a qué altura queda el cuello
    if (L.pat !== undefined) tela = L.pat;
    var bc0 = pal.bot, telaP = L.legs === 'short' ? 0 : deco === 'terno' ? 7 : deco === 'buzo' || deco === 'seleccion' ? 0 : (bc0[2] >= bc0[0] - 6 || R(41) > 0.6) ? 1 : 0;

    /* ---- sangre, mugre y color ---- */
    var bA = L.blood ? Math.min(2, L.blood) * 0.5 : (zom ? 0.25 + 0.3 * R(13) : 0), fb = L.faceBlood ? 1 : (zom ? R(14) * 0.8 : 0);
    function wet(x, y, z, part) {   // cuánta sangre: la boca y lo que chorrea al pecho, las manos, alguna salpicadura
      if (!zom && !L.blood) return 0;
      var lz = (z - ch) / hk, a = 0;
      a = Math.max(a, fb * 0.8 * ss(0.050, 0.010, Math.abs(y + 0.012 * (R(33) - 0.5)) + Math.max(0, lz - 0.066) * 2.6) * ss(0.030, 0.062, x / hk - hx0) * (lz < 0.1 && lz > -0.03 ? 1 : 0));
      a = Math.max(a, (fb * 0.42 + bA * 0.38) * ss(0.135, 0.01, Math.abs(y + 0.07 * (R(15) - 0.5) + 0.10 * (ns(z * 9, S1, 1) - 0.5))) * ss(Z(1.02), Z(1.40), z) * ss(0.0, 0.05, x) * (z < ch ? 1 : 0));
      a = Math.max(a, bA * 0.75 * ss(ua + 0.08, wl + 0.03, part === 'arm' ? AL[0] : 0) * (y > 0 === R(16) > 0.35 ? 1 : 0.45));
      a = Math.max(a, bA * 1.1 * ss(0.68, 0.84, ns(x * 7 + S1, y * 7, z * 6)));
      return cl(a * (0.25 + 1.35 * ns(x * 21, y * 21 + S1, z * 11)), 0, 1);
    }
    var skin0 = zom ? mixc(pal.skin, [148, 140, 118], 0.35) : pal.skin, red = zom ? [120, 74, 66] : [186, 84, 66], stub = !fem && !kid && !L.beard && L.mouth !== 'beard' && R(17) > 0.35 ? 0.5 : 0;
    function skinC(x, y, z, k) { var c = shc(skin0, 0.93 + 0.14 * ns(x * 34, y * 34, z * 34)); c = mixc(c, red, 0.16 * ss(0.45, 0.8, ns(x * 13 + 3, y * 13, z * 13))); if (zom) c = mixc(c, [92, 84, 70], 0.55 * ss(0.48, 0.80, ns(x * 9 + S1, y * 9, z * 9))); return c; }
    function bones(x, y, z) {   // tronco y brazos
      armL(x, y, z); var l = AL[0], o = AL[1], wA = ss(-0.045, 0.080, l) * (1 - ss(0.045, 0.095, -o)), A = y > 0 ? 3 : 4, F = y > 0 ? 7 : 8;
      if (l > ua - 0.10 && wA > 0.5) return [A, F, ss(ua - 0.05, ua + 0.05, l)];
      if (wA > 0.002) return [1, A, wA];
      if (z > d.neck - 0.02) return [1, 2, ss(d.neck - 0.02, d.neck + 0.05, z)];
      return [0, 1, ss(Z(0.97), Z(1.13), z)];
    }
    function bonesL(x, y, z) {   // piernas
      var T = y > 0 ? 5 : 6, C = y > 0 ? 9 : 10; if (z < kz + 0.07) return [T, C, ss(kz + 0.055, kz - 0.055, z)];
      return [0, T, ss(hz + 0.075, hz - 0.075, z) * (z > hz - 0.09 ? ss(0.0, 0.045, Math.abs(y)) : 1)];
    }
    var cov = function (x, y, z) { var a = shirtF(x, y, z); return hasPants ? Math.min(a, pantsF(x, y, z)) : a; };
    AOF = function (x, y, z) { var f = Math.min(shirtF(x, y, z), headLo(x, y, z)); return hasPants ? Math.min(f, pantsF(x, y, z)) : Math.min(f, legF(x, Math.abs(y), z)); };

    /* ---- mallas ---- */
    var aW = shY + (wl + 0.02) * sa + 0.05, zA = shZ - wl * ca - 0.06, c;
    // piel del cuerpo (lo que la ropa no tapa)
    c = 0.0165 * hs;
    var needL = L.skirt || !longP || torn > 0.35, zb = needL ? az - 0.01 : Z(1.0);
    net(O, bodyF, [-0.16, -aW, zb, 0.18, aW, Z(1.50) + 0.02, 0], c, function (p) {
      var x = p[0], y = p[1], z = p[2], k = cov(x, y, z); armL(x, y, z); var ia = AL[1] > -0.10; if ((ia && AL[0] > wl - 0.012) || z > Z(1.50) + 0.01) return null; if (k < -0.007) return null;
      var arm = ia && AL[0] > 0.05 && Math.abs(y) > shY, b = z < hz - 0.02 && !arm ? bonesL(x, y, z) : bones(x, y, z); if (z < az + 0.02 && !bare && !arm) return null;
      var C0 = skinC(x, y, z), m = M.SKIN; if (L.gloves && arm && AL[0] > wl - 0.05) { C0 = [44, 42, 42]; m = M.LEATHER; } if (L.socks && z < az + 0.09 && !arm) { C0 = lib.colOf(L.socks, [225, 222, 214]); m = M.CLOTH; }
      return [C0, m, b[0], b[1], b[2], wet(x, y, z, arm ? 'arm' : '')];
    }, 0.02);
    // manos
    [1, -1].forEach(function (sd) {
      var hx = 0.075 * hsz, cy = shY + (wl + 0.085 * hsz) * sa, cz = shZ - (wl + 0.085 * hsz) * ca, r = 0.135 * hsz;
      net(O, handF, [-hx - 0.02, sd > 0 ? cy - r : -cy - r, cz - r, hx + 0.02, sd > 0 ? cy + r : -cy + r, cz + r], 0.0045 * hs, function (p, n) {
        var x = p[0], y = p[1], z = p[2]; armL(x, y, z); if (AL[0] < wl - 0.022) return null; if (!vest && L.slv !== 'short' && shirtF(x, y, z) < -0.008) return null;
        var l = AL[0], o = AL[1], h = (l - wl) / hsz, w = (x * cr - o * sr) / hsz, nn = -(o * cr + x * sr) / hsz, C0 = skinC(x, y, z), m = M.SKIN, i, back = -(n[1] * sd * ca + n[2] * sa) * cr - n[0] * sr;   // back < 0: el dorso
        for (i = 0; i < 5; i++) { var q = i < 4 ? FG[i] : TH, a = q[3], b = q[2], dt = Math.sqrt((w - a[0]) * (w - a[0]) + (h - a[1]) * (h - a[1]) + (nn - a[2]) * (nn - a[2])); if (dt < 0.0125 && back < 0.25) C0 = mixc(C0, zom ? [74, 62, 48] : [226, 178, 158], 0.75); else if (dt < 0.02) C0 = mixc(C0, red, 0.16); var e = i < 4 ? q[1] : q[2], de = Math.abs(w - e[0]) + Math.abs(h - e[1]) + Math.abs(nn - e[2]); if (de < 0.016 && back < 0) C0 = mixc(C0, red, 0.22); }
        if (zom) C0 = mixc(C0, [58, 46, 36], 0.45 * ss(0.05, 0.16, h)); if (L.gloves) { C0 = lib.colOf(L.gloves, [44, 42, 42]); m = M.LEATHER; }
        return [C0, m, y > 0 ? 7 : 8, 0, 0, Math.min(1, wet(x, y, z, 'arm') * 1.15)];
      }, 0.006);
    });
    // la ropa
    var fine = L.stripes2 || deco === 'stripes' || deco === 'vstripe' ? 0.0105 : 0.0150, nz1 = Z(1.50), topAt = lib.topAt;
    net(O, shirtF, [-0.19, vest ? -0.26 : -aW, hem - 0.05, 0.22 + bel, vest ? 0.26 : aW, Z(1.50) + 0.035], fine * hs, function (p, n) {
      var x = p[0], y = p[1], z = p[2], b = bones(x, y, z), l = AL[0], o = AL[1], arm = l > 0.055 && o > -0.075, th = arm ? Math.atan2(o, x) : Math.atan2(y, x), zt = cl((z - waistZ) / (nz1 - waistZ), 0, 1), t, C0;
      if (z < hem + 0.03 && n[2] < -0.75) return [shc(pal.top, 0.35), M.CLOTH, b[0], b[1], b[2], 0, 0.5];
      if (arm && l > slv - 0.012 && n[1] * (y > 0 ? sa : -sa) - n[2] * ca > 0.75) return [shc(pal.slv, 0.3), M.CLOTH, b[0], b[1], b[2], 0, 0.4];
      t = topAt(L, pal, arm ? 'arm' : 'torso', th, zt, p, y > 0 ? 1 : -1); C0 = tela === 2 || tela > 7 ? pal.top : t[0];
      if (arm && L.slv !== 'none' && l > slv - 0.022) C0 = shc(C0, 0.86);
      C0 = mixc(shc(C0, 0.90 + 0.16 * ns(x * 9, y * 9, z * 9)), [104, 92, 72], (zom ? 0.42 : 0.06) * ss(0.42, 0.85, ns(x * 6 + 9, y * 6, z * 5 + S1)) + (zom ? 0.16 : 0.03));
      return [C0, M.CLOTH, b[0], b[1], b[2], wet(x, y, z, arm ? 'arm' : '')];
    }, 0.022, tela);
    if (hasPants) net(O, pantsF, [-0.19, -0.26 * wK, pantH - 0.06, 0.20 + bel, 0.26 * wK, waistZ + 0.02], 0.0155 * hs, function (p, n) {
      var x = p[0], y = p[1], z = p[2]; if (shirtF(x, y, z) < -0.012) return null;
      var b = bonesL(x, y, z), C0 = pal.bot, m = M.CLOTH, yy = Math.abs(y) - leg;
      if (n[2] < -0.75 && z < pantH + 0.03) return [shc(C0, 0.3), M.CLOTH, b[0], b[1], b[2], 0, 0.4];
      if (z > waistZ - 0.038 && deco !== 'overol') { C0 = [44, 34, 28]; m = M.LEATHER; if (x > 0.05 && Math.abs(y) < 0.022) { C0 = [150, 146, 136]; m = M.METAL; } }
      else { if (L.stripeLeg && Math.abs(yy) > 0.0 && yy > 0.03 && Math.abs(x) < 0.02) C0 = lib.colOf([L.stripeLeg, L.stripeLeg, L.stripeLeg], [230, 230, 220]); C0 = shc(C0, 0.92 + 0.14 * ns(x * 8, y * 8, z * 8) + 0.10 * Math.exp(-(z - kz) * (z - kz) / 0.006) * ss(0.02, 0.06, x)); }
      if (Math.abs(z - pantH - 0.02) < 0.006 && !zom) C0 = shc(C0, 0.8);
      C0 = mixc(C0, [96, 84, 64], (zom ? 0.5 : 0.10) * ss(0.4, 0.85, ns(x * 6, y * 6 + S1, z * 5)) + (zom ? 0.45 : 0.18) * ss(az + 0.28, az, z));
      return [C0, m, b[0], b[1], b[2], wet(x, y, z, '') * 0.8];
    }, 0.022, telaP);
    // pies
    [1, -1].forEach(function (sd) {
      var BX = [-0.09, sd * fy - 0.075, -0.01, 0.215, sd * fy + 0.085, bare ? az + 0.05 : 0.125], bc = sd > 0 ? 9 : 10; if (sd < 0) { BX[1] = -fy - 0.085; BX[4] = -fy + 0.075; }
      if (bare) {
        net(O, footF, BX, 0.0072 * hs, function (p, n) { if (p[2] > az + 0.035) return null; footL(p[0], Math.abs(p[1]), p[2]); return [mixc(skinC(p[0], p[1], p[2]), FL[0] > 0.142 && n[2] > 0.3 ? [214, 176, 156] : [90, 74, 58], FL[0] > 0.142 && n[2] > 0.3 ? 0.5 : 0.3), M.SKIN, bc, 0, 0, 0]; }, 0.008);
        if (!zom || R(18) > 0.3) net(O, soleF, BX, 0.0072 * hs, function (p) { return [p[2] < 0.012 ? shc(pal.shoe, 0.7) : pal.shoe, M.LEATHER, bc, 0, 0, 0]; }, 0.02);
      } else net(O, shoeF, BX, 0.0088 * hs, function (p, n) {
        footL(p[0], Math.abs(p[1]), p[2]); if (p[2] > 0.09 && longP && pantsF(p[0], p[1], p[2]) < -0.012) return null;
        var C0 = pal.shoe, white = lib.lumc(pal.shoe) > 130; if (p[2] < 0.0265) C0 = white ? [188, 182, 170] : [26, 24, 23]; else if (FL[0] > 0.02 && FL[0] < 0.09 && Math.abs(FL[1]) < 0.02 && Math.sin(FL[0] * 420) > 0.2) C0 = white ? [210, 206, 196] : [70, 64, 58];
        return [mixc(C0, [98, 84, 64], 0.30 + 0.35 * ss(0.4, 0.8, ns(p[0] * 20, p[1] * 20, p[2] * 20))), M.LEATHER, bc, 0, 0, 0];
      }, 0.012);
    });
    // la cabeza
    var hs2 = (L.hair && L.hair.s) || 'corto', bald = hs2 === 'calvo', hatK = L.hat && L.hat.k, hatOn = hatK && !/vincha|tiara|aureola|corona/.test(hatK), hairC = hs2 === 'cana' ? [168, 162, 154] : mixc(pal.hair, zom ? [70, 60, 48] : pal.hair, 0.3), beard = L.mouth === 'beard' || L.beard;
    function hairAt(x, y, z) {   // 0..1: ¿aquí nace pelo? (cabeza local)
      if (bald) return 0; var a = Math.atan2(Math.abs(y), x + 0.012), line = a < 0.75 ? 0.196 - 0.010 * a + 0.004 * Math.sin(a * 9 + R(19) * 6) : (a < 1.35 ? mix(0.188, 0.118, (a - 0.75) / 0.6) : (a < 1.75 ? 0.150 : mix(0.110, 0.062, cl((a - 1.75) / 0.9, 0, 1))));
      if (hs2 === 'cana') line += 0.018 * ss(0.9, 0.2, a); var h = ss(line - 0.003, line + 0.007, z); if (zom && torn > 0.6) h *= 1 - ss(0.66, 0.78, ns(x * 26 + S1, y * 26, z * 26)); return h;
    }
    net(O, headF, [-0.125 * hk, -0.092 * hk, Z(1.475), 0.135 * hk, 0.092 * hk, ch + 0.240 * hk], [0.0041, 0.0074, 0.0130][lod], function (p, n) {
      var x = p[0] / hk - hx0, y = p[1] / hk, z = (p[2] - ch) / hk, ay = Math.abs(y); if (p[2] < Z(1.487)) return null; if (cov(p[0], p[1], p[2]) < -0.012) return null;
      var C0 = skinC(p[0], p[1], p[2]), m = M.SKIN, jz = z + mo * 1.5 * ss(0.085, 0.045, z), w = wet(p[0], p[1], p[2], ''), lx = x + ay * ay * 9, b = [1, 2, ss(d.neck - 0.03, d.neck + 0.035, p[2])];
      if (z > -0.01) {
        C0 = mixc(C0, red, 0.30 * ss(0.022, 0.008, ay) * ss(0.088, 0.108, x) + 0.16 * ss(0.03, 0.012, Math.abs(z - 0.098)) * ss(0.026, 0.045, ay) * ss(0.02, 0.05, x) + 0.26 * (ay > 0.071 && x < 0.02 && z > 0.08 && z < 0.155 ? 1 : 0));
        var sk = Math.sqrt((ay - ex) * (ay - ex) * 0.6 + (z - ez + 0.003) * (z - ez + 0.003)); if (x > 0.05) { C0 = mixc(C0, zom ? [66, 40, 38] : [128, 74, 60], (zom ? 0.72 : 0.26) * ss(0.021, 0.008, sk)); if (Math.abs(ay - ex) < 0.0155 && x > exx + 0.002 && Math.abs(z - ez - 0.0002) < 0.0072 && n[0] < 0.62) C0 = mixc(C0, [40, 24, 22], 0.55); }
        if (stub) C0 = mixc(C0, shc(hairC, 0.9), stub * 0.62 * ss(0.082, 0.066, z + ay * 0.25) * ss(-0.02, 0.02, x + 0.4 * (0.05 - z)) * (0.6 + 0.4 * ns(x * 300, y * 300, z * 300)) * (z > -0.004 ? 1 : 0));
        var lip = Math.max(ss(0.0078, 0.0045, Math.abs(z - 0.0645) + Math.max(0, ay - 0.004) * 0.16), ss(0.0082, 0.0048, Math.abs(jz - 0.0545) + ay * 0.18)) * ss(0.0265, 0.0215, ay) * ss(0.0835, 0.0875, lx); if (lip > 0) C0 = mixc(C0, zom ? [96, 62, 58] : (fem ? [168, 70, 68] : [150, 84, 74]), 0.72 * lip);
        if (x > 0.05 && lx < 0.0865 && ay < (zom ? 0.023 : 0.0165) && z < 0.0625 && jz > 0.056 && mo > 0) { C0 = [34, 12, 12]; m = M.SKIN; }   // la boca por dentro
        var h = hairAt(x, y, z); if (h > 0.02) { C0 = mixc(C0, shc(hairC, 0.60), h * 0.97); if (h > 0.5) m = M.HAIR; }
      }
      if (z > -0.014) { var jw2 = jawW(x, y, z); if (jw2 > 0.004) b = [2, 11, jw2]; else { var cw = cejaW(x, y, z); if (cw > 0.004) b = [2, 15, cw]; } }
      return [C0, m, b[0], b[1], b[2], w];
    }, 0.012);

    /* ---- ojos, dientes, pelo ---- */
    function march(dx, dy, dz) { var t = 0.03, i, f; for (i = 0; i < 40; i++) { f = face(-0.012 + dx * t, dy * t, 0.135 + dz * t); if (Math.abs(f) < 0.0003) break; t -= f < -0.02 ? f * 0.9 : f * 0.8; } return [-0.012 + dx * t, dy * t, 0.135 + dz * t]; }
    function toB(p) { return [(p[0] + hx0) * hk, p[1] * hk, ch + p[2] * hk]; }
    var ec = L.eyes === 'blind' || (zom && R(30) > 0.72) ? [196, 200, 194] : (zom ? [150, 140, 96] : (L.eyeC ? lib.colOf(L.eyeC, [70, 46, 30]) : [[62, 38, 22], [48, 30, 20], [84, 56, 30]][Math.floor(R(31) * 3)]));
    if (L.eyes !== 'shades') [1, -1].forEach(function (s) {
      var nu = lod ? 8 : 14, nv = lod ? 6 : 10, base = O.n, i, j, C1 = [exx, ex * s, ez + (s > 0 ? asym * 0.3 : 0)], look = zom ? 0.10 * (R(32) - 0.5) : 0;
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var a = i / nu * 6.28318, r = j / nv * 1.45, sn = Math.sin(r), n = [Math.cos(r), Math.cos(a) * sn, Math.sin(a) * sn]; O.put(toB([C1[0] + n[0] * er, C1[1] + n[1] * er, C1[2] + n[2] * er]), n, ec, M.EYE, s > 0 ? 13 : 14, 0, 0, 0.5 + 0.5 * (n[1] + look), 0.5 + 0.5 * (n[2] + (zom ? 0.06 : 0.02))); }
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var q = base + j * (nu + 1) + i; O.i.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
    });
    // los párpados (hueso 12, modelos3d.js lidMat): una cáscara entre el globo y la carne, esculpida cerrada; abierta, gira hacia arriba y se esconde bajo la ceja. Los zombies no pestañean
    var lid = !zom && L.eyes !== 'shades' && lod < 2;
    if (lid) [1, -1].forEach(function (s) {
      var base = O.n, nu = 10, nv = 7, i, j, R1 = er + 0.0013, piel = skinC(toB([exx + er, ex * s, ez + 0.012])[0], ex * s * hk, ch + (ez + 0.012) * hk).slice(0, 3), c1 = mixc(piel, [128, 74, 60], 0.22);
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var la = (i / nu - 0.5) * 2.7, th = 0.90 - 1.24 * j / nv, n = [Math.cos(la) * Math.cos(th), Math.sin(la), Math.cos(la) * Math.sin(th)]; O.put(toB([exx + n[0] * R1, ex * s + n[1] * R1, ez + n[2] * R1]), n, j >= nv - 1 ? [44, 28, 24] : c1, M.SKIN, 12, 0, 0, 0, 0.8); }
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var q = base + j * (nu + 1) + i; O.i.push(q, q + nu + 2, q + 1, q, q + nu + 1, q + nu + 2); }
    });
    function blob(c0, r, col, m, bone, nu, nv, aoK) { var base = O.n, i, j; for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) { var a = i / nu * 6.28318, b = j / nv * 3.14159, n = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), Math.cos(b)], q = [n[0] / r[0], n[1] / r[1], n[2] / r[2]], l = Math.hypot(q[0], q[1], q[2]); O.put([c0[0] + n[0] * r[0], c0[1] + n[1] * r[1], c0[2] + n[2] * r[2]], [q[0] / l, q[1] / l, q[2] / l], col, m, bone, 0, 0, 0, aoK === undefined ? 1 : aoK); } for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var k = base + j * (nu + 1) + i; O.i.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); } }
    if (mo > 0.004 && lod < 2) for (var ti = -4; ti <= 3; ti++) for (var row = 0; row < 2; row++) {
      if (zom && h1(ti + 9, row, sd0 & 1023) > 0.86) continue; var ta = (ti + 0.5) * 0.0052, tx = 0.0815 - ta * ta * 20;
      blob(toB([tx - row * 0.0015, ta, row ? 0.0500 - mo * 1.45 : 0.0615]), [0.0024 * hk, 0.0025 * hk, (row ? 0.0040 : 0.0050) * hk], zom ? [150, 132, 92] : [222, 214, 196], M.GLOSS, row ? 11 : 2, 6, 4, 0.55);
    }
    if (L.eyes === 'shades') [1, -1].forEach(function (s) { blob(toB([0.088, s * 0.032, 0.128]), [0.004 * hk, 0.026 * hk, 0.019 * hk], [10, 10, 12], M.GLOSS, 2, 12, 6); blob(toB([0.04, s * 0.069, 0.132]), [0.05 * hk, 0.002 * hk, 0.003 * hk], [14, 14, 16], M.GLOSS, 2, 6, 4); });
    // mechones: cintas finas que nacen de la piel y caen
    function strand(root, n, dir, len, wd, seg, grav, curl, col, bone, wav) {
      var p = root.slice(), v = [dir[0], dir[1], dir[2]], base = O.n, k, off = 0, st = len / seg, sN = n.slice();
      for (k = 0; k <= seg; k++) {
        var t = k / seg; if (len > 0.1 && p[2] < 0.055 && p[0] > 0.004) off = 1; var wdt = (off ? 0 : 1) * wd * (k === seg ? 0.12 : (0.75 + 0.5 * Math.sin(t * 3.1) * (1 - t * 0.5))), sx = v[1] * sN[2] - v[2] * sN[1], sy = v[2] * sN[0] - v[0] * sN[2], sz = v[0] * sN[1] - v[1] * sN[0], sl = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1, B = toB(p), nn = [sN[0], sN[1], sN[2]], cc = shc(col, 0.62 + 0.5 * t), bw = bone;
        sx *= wdt / sl * 0.5 * hk; sy *= wdt / sl * 0.5 * hk; sz *= wdt / sl * 0.5 * hk;
        O.put([B[0] - sx, B[1] - sy, B[2] - sz], nn, cc, M.HAIR, bw, 1, p[2] < 0 ? 0.35 : 0, 8, 0.5 + 0.5 * t); O.put([B[0] + sx, B[1] + sy, B[2] + sz], nn, cc, M.HAIR, bw, 1, p[2] < 0 ? 0.35 : 0, 10, 0.5 + 0.5 * t);   // 8..10 = de un borde al otro: agreste.js parte la cinta en pelos
        if (k) { var q = O.n - 4; O.i.push(q, q + 1, q + 3, q, q + 3, q + 2); }
        if (off) continue; p[0] += v[0] * st; p[1] += v[1] * st; p[2] += v[2] * st;
        v[2] -= grav * st * 30; if (p[2] < 0.06 && p[0] > -0.03) v[0] -= 0.45; if (curl) { v[0] += Math.sin(p[2] * 210 + wav) * curl; v[1] += Math.cos(p[2] * 190 + wav * 1.7) * curl; }
        // que no se meta en la cabeza
        var f = face(p[0], p[1], p[2]) - 0.003, e = 0.002; if (p[2] < 0.03) f = Math.min(f, Math.sqrt((p[0] + 0.03) * (p[0] + 0.03) + p[1] * p[1]) - 0.066 - Math.max(0, -p[2] - 0.06) * 1.1);
        if (f < 0.004) { var gx = face(p[0] + e, p[1], p[2]) - face(p[0] - e, p[1], p[2]), gy = face(p[0], p[1] + e, p[2]) - face(p[0], p[1] - e, p[2]), gz = face(p[0], p[1], p[2] + e) - face(p[0], p[1], p[2] - e), g = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= g; gy /= g; gz /= g; if (p[2] < 0.03) { gx = p[0] + 0.03; gy = p[1]; gz = 0; g = Math.hypot(gx, gy) || 1; gx /= g; gy /= g; }
          if (f < 0) { p[0] -= gx * f; p[1] -= gy * f; p[2] -= gz * f; } var dn = v[0] * gx + v[1] * gy + v[2] * gz; if (dn < 0) { v[0] -= gx * dn; v[1] -= gy * dn; v[2] -= gz * dn; } sN = [mix(sN[0], gx, 0.5), mix(sN[1], gy, 0.5), mix(sN[2], gz, 0.5)]; }
        var vl = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; v[0] /= vl; v[1] /= vl; v[2] /= vl;
      }
    }
    var Hst = { corto: [0.032, 0.0088, 0.35, 0.0, 0.30], cana: [0.028, 0.0080, 0.3, 0.0, 0.32], largo: [0.27, 0.0105, 2.4, 0.03, 0.06], trenzas: [0.075, 0.0080, 0.6, 0, 0.12], grena: [0.075, 0.0085, 0.8, 0.22, 0.6], alex: [0.068, 0.0080, 0.75, 0.16, 0.55], afro: [0.050, 0.0090, 0.0, 0.8, 1.6], rulos: [0.060, 0.0085, 0.5, 0.7, 0.8], 'moño': [0.060, 0.0080, 0.0, 0, 0.10] }[hs2] || [0.030, 0.0070, 0.35, 0, 0.4];
    if (!bald) {
      var cnt = Math.round([1050, 330, 120][lod] * (hs2 === 'largo' ? 0.8 : 1)), wd = Hst[1] * [1, 1.9, 3.2][lod], sg = hs2 === 'largo' ? [8, 5, 4][lod] : [3, 2, 2][lod], si;
      for (si = 0; si < cnt; si++) {
        var fz = 1 - 1.62 * (si + 0.5) / cnt, fr = Math.sqrt(Math.max(0, 1 - fz * fz)), fa2 = si * 2.399963, dx = Math.cos(fa2) * fr, dy = Math.sin(fa2) * fr, r = march(dx, dy, fz); if (hairAt(r[0], r[1], r[2]) < 0.5) continue; if (hatOn && r[2] > (hatK === 'capucha' ? 0 : 0.160)) continue;
        var e2 = 0.003, n0 = [face(r[0] + e2, r[1], r[2]) - face(r[0] - e2, r[1], r[2]), face(r[0], r[1] + e2, r[2]) - face(r[0], r[1] - e2, r[2]), face(r[0], r[1], r[2] + e2) - face(r[0], r[1], r[2] - e2)], nl2 = Math.hypot(n0[0], n0[1], n0[2]) || 1; n0 = [n0[0] / nl2, n0[1] / nl2, n0[2] / nl2];
        // el pelo sale del remolino hacia afuera; el moño y las trenzas, peinados hacia atrás
        var fl = hs2 === 'moño' ? [-0.10 - r[0], -r[1], 0.17 - r[2]] : [r[0] + 0.052, r[1] * 1.1, r[2] - 0.236], fd = fl[0] * n0[0] + fl[1] * n0[1] + fl[2] * n0[2]; fl = [fl[0] - n0[0] * fd, fl[1] - n0[1] * fd, fl[2] - n0[2] * fd]; var fk = Math.hypot(fl[0], fl[1], fl[2]) || 1, lf = Hst[4] * (0.6 + 0.8 * h1(si, 3, sd0 & 255)), jt = hs2 === 'largo' ? (zom ? 0.35 : 0.14) : (hs2 === 'alex' || hs2 === 'grena' || zom ? 0.75 : 0.35);
        fl = [fl[0] / fk + n0[0] * lf + (h1(si, 1, 5) - 0.5) * jt, fl[1] / fk + n0[1] * lf + (h1(si, 2, 5) - 0.5) * jt, fl[2] / fk + n0[2] * lf + (h1(si, 4, 5) - 0.5) * jt]; fk = Math.hypot(fl[0], fl[1], fl[2]) || 1; fl = [fl[0] / fk, fl[1] / fk, fl[2] / fk];
        if (hs2 === 'largo' && r[0] > -0.01) { var sg2 = r[1] + 0.008 * (sd0 & 1 ? 1 : -1) > 0 ? 1 : -1; fl = [-0.55 - 6 * r[0], sg2 * 1.0, 0.10]; fk = Math.hypot(fl[0], fl[1], fl[2]); fl = [fl[0] / fk, fl[1] / fk, fl[2] / fk]; }   // raya al medio: la cara queda libre
        var fr0 = hs2 === 'largo' && r[0] > 0.03 ? 0.75 : 1, shd = 0.72 + 0.62 * h1(si, 7, 1);
        strand([r[0] + n0[0] * 0.001, r[1] + n0[1] * 0.001, r[2] + n0[2] * 0.001], n0, fl, Hst[0] * fr0 * (0.65 + 0.6 * h1(si, 5, 2)) * (r[0] > 0.06 && hs2 !== 'largo' ? 0.8 : 1), wd, sg, Hst[2] * 0.55, Hst[3] * (zom ? 1.2 : 1), hs2 === 'cana' && h1(si, 9, 1) > 0.6 ? [110, 104, 98] : shc(hairC, shd), 2, h1(si, 8, 3) * 6.3);
      }
      if (hs2 === 'moño') blob(toB([-0.118, 0, 0.175]), [0.034 * hk, 0.040 * hk, 0.036 * hk], hairC, M.HAIR, 2, 12, 8);
      if (hs2 === 'trenzas') [1, -1].forEach(function (s) { for (var k = 0; k < 9; k++) blob(toB([-0.045 + 0.004 * k, s * (0.074 + 0.004 * Math.sin(k * 3.14)), 0.055 - k * 0.026]), [0.016 * hk, 0.015 * hk, 0.0185 * hk], shc(hairC, 0.8 + 0.3 * (k % 2)), M.HAIR, k < 3 ? 2 : 1, 8, 5); });
    }
    // cejas, barba, bigote
    if (lod < 2) {
      [1, -1].forEach(function (s) { for (var k = 0; k < (lod ? 12 : 34); k++) { var t = (k + 0.5) / (lod ? 12 : 34), by = 0.013 + t * 0.035, bz = 0.1475 + 0.0045 * Math.sin(t * 2.4) + (h1(k, s + 3, 1) - 0.5) * 0.0045, q = march(Math.cos(by / 0.09), s * Math.sin(by / 0.09), (bz - 0.135) / 0.1); strand([q[0], q[1], bz], [0.9, s * 0.35, 0.2], [-0.10 - t * 0.35, s * 0.85, 0.42 - t * 0.5], 0.0085, (lod ? 0.004 : 0.0020) * (fem ? 0.7 : 1), 2, 0, 0, shc(hairC, 0.8), 15, 0); } });
      if (beard || L.mustache) for (var bi = 0; bi < (lod ? 200 : 620); bi++) {
        var bu = h1(bi, 21, 3), bv = h1(bi, 22, 3), an = (bu - 0.5) * 2.5, bz2 = beard ? mix(0.008, 0.088, bv) : mix(0.071, 0.080, bv), q2 = march(Math.cos(an), Math.sin(an), (bz2 - 0.135) / 0.085); if (q2[2] > 0.071 + 0.025 * Math.abs(Math.sin(an)) + 0.010) continue; if (Math.abs(q2[1]) < 0.025 && q2[2] > 0.047 && q2[2] < 0.070 && q2[0] > 0.05) continue; if (!beard && Math.abs(q2[1]) > 0.027) continue;
        strand(q2, [Math.cos(an) * 0.9, Math.sin(an) * 0.9, -0.2], [Math.cos(an) * 0.45, Math.sin(an) * 0.45 + (h1(bi, 1, 9) - 0.5) * 0.7, -0.8], (beard ? 0.026 : 0.013) * (0.6 + 0.8 * h1(bi, 2, 9)), lod ? 0.008 : 0.0042, 2, 0.2, 0.1, shc(hairC, 0.7 + 0.6 * h1(bi, 3, 9)), jawW(q2[0], q2[1], q2[2]) > 0.5 ? 11 : 2, bi);
      }
    }

    /* ---- lo que se reusa de humanos3d.js: falda, sombrero, mochila, cartera ---- */
    var G2 = new lib.Geo();
    if (L.skirt) lib.skirt(G2, L, d, pal, waistZ);
    if (hatK) {
      var tab = [], NA = 32, NZ = 20, za = 0.05, zz; for (zz = 0; zz <= NZ; zz++) for (var ia = 0; ia < NA; ia++) { var rz = mix(za, 0.2325, zz / NZ), an2 = ia / NA * 6.28318, t0 = 0.12, k3; for (k3 = 0; k3 < 30; k3++) { var f3 = face(-0.012 + Math.cos(an2) * t0, Math.sin(an2) * t0, rz); if (f3 < 0.0004) break; t0 -= f3 * 0.8; if (t0 < 0) { t0 = 0; break; } } tab.push(t0); }
      var hp = function (th, rz) { var a = ((th / 6.28318) % 1 + 1) % 1 * NA, i = Math.floor(a) % NA, u = a - Math.floor(a), v = cl((rz - za) / (0.2325 - za), 0, 1) * NZ, j = Math.min(NZ - 1, Math.floor(v)), w = v - j, r = mix(mix(tab[j * NA + i], tab[j * NA + (i + 1) % NA], u), mix(tab[(j + 1) * NA + i], tab[(j + 1) * NA + (i + 1) % NA], u), w) + 0.004; return [-0.012 + Math.cos(th) * r, Math.sin(th) * r, rz]; };
      lib.hat(G2, L, d, pal, { hp: hp, H: toB, top: 0.2325 });
    }
    if (L.backpack) lib.backpack(G2, L, d, pal, lib.colOf(L.backpack, [60, 60, 120]));
    if (L.bag) lib.ellipsoid(G2, 12, 10, [0.02, d.hipW + 0.075, Z(0.95)], [0.075, 0.035, 0.085], function () { return [lib.colOf(L.bag, [90, 60, 40]), M.LEATHER, 0, 0, 0]; });
    if (L.fanny) lib.ellipsoid(G2, 12, 8, [0.115, 0, waistZ + 0.01], [0.04, 0.09, 0.035], function () { return [lib.colOf(L.fanny, [60, 40, 26]), M.LEATHER, 0, 0, 0]; });
    var base2 = O.n, vv = G2.v, r2; for (r2 = 0; r2 < vv.length; r2 += 13) { var mm = Math.round(-vv[r2 + 11] * 10), px = vv[r2], py = vv[r2 + 1], pz = vv[r2 + 2]; for (var c2 = 0; c2 < 13; c2++) O.v.push(vv[r2 + c2]); O.v[O.v.length - 7] = (zom && mm === 2 ? 0.45 * wet(px, py, pz, '') : 0) + (mm === 2 && L.skirt && pz < waistZ + 0.04 && tela === 2 ? 4 : 0); O.v[O.v.length - 6] = mm === 2 ? 0.75 + 0.25 * ns(px * 30, py * 30, pz * 12) : 1; O.n++; }
    for (r2 = 0; r2 < G2.i.length; r2++) O.i.push(G2.i[r2] + base2);

    AOF = null;
    var s = d.s, V = new Float32Array(O.v), i0; for (i0 = 0; i0 < V.length; i0 += 13) { V[i0] *= s; V[i0 + 1] *= s; V[i0 + 2] *= s; }
    return { v: V, n: O.n, idx: O.n < 65536 ? new Uint16Array(O.i) : new Uint32Array(O.i), ni: O.i.length, d: { s: s, hip: d.hip, neck: d.neck, knee: kz, ankle: az, shY: shY, shZ: shZ, legY: leg, ua: ua, fa: fa, hand: d.hand, H: d.H, hipW: d.hipW, chin: ch, hk: hk, mo: mo, lid: lid ? [(exx + hx0) * hk, ch + ez * hk] : null, eye: L.eyes === 'shades' ? null : [(exx + hx0) * hk, ex * hk, ch + ez * hk, asym * 0.3 * hk], blind: L.eyes === 'blind' } };
  }

  /* ================= PEDIDOS ================= */
  function rigOf(d) {
    var s = d.s;
    return { v2: true, nb: 11, s: s, abd: P.abd, hipZ: d.hip * s, torsoH: (d.neck - d.hip) * s, neckZ: d.neck * s, shY: d.shY * s, shZ: (d.shZ - d.hip) * s, legY: d.legY * s, ua: d.ua * s, fa: d.fa * s, hand: d.hand * s,
      thigh: (d.hip - d.knee) * s, shin: (d.knee - d.ankle) * s, armL: (d.ua + d.fa + d.hand * 0.5) * s, H: d.H, headH: (1.75 - d.neck) * s, backX: -0.145 * s, chestX: 0.13 * s, hipW: d.hipW * s, headO: [0.014 * d.hk * s, 0, (d.chin - d.neck) * s], hk: d.hk,
      jaw: d.mo === undefined ? null : [0.020 * d.hk * s, 0, (d.chin + 0.072 * d.hk) * s, d.mo === 0.0055 ? -0.095 : 0],
      lid: d.lid ? [d.lid[0] * s, 0, d.lid[1] * s] : null, eye: d.eye ? d.eye.map(function (v) { return v * s; }) : null, blind: d.blind };
  }
  function meshOf(r) { return { v: r.v, n: r.n, idx: r.idx, ni: r.ni, gen: 1, skin2: true, min: [-6, -6, 0], max: [6, 6, r.d.H] }; }
  if (typeof document === 'undefined') {   // dentro del Worker: un pedido = una persona y sus niveles
    W.onmessage = function (e) {
      var q = e.data, t = performance.now();
      try { q.ks.forEach(function (k, i) { var r = make(q.L, k); W.postMessage({ id: q.id, k: k, r: r, end: i === q.ks.length - 1, ms: performance.now() - t }, [r.v.buffer, r.idx.buffer]); }); } catch (er) { W.postMessage({ id: q.id, end: true, err: String(er && er.stack || er) }); }
    };
    return;
  }
  /* La cola: primero quien está a la vista, después los demás del nivel (prewarm). De entrada solo «medio» y «lejos» (rápido); el nivel «cerca» se
     pide cuando la persona se acerca (lod). Cada Worker lleva un pedido a la vez, así el orden se respeta. */
  var REQ = {}, WK = null, JOB = [], nid = 1;
  function workers() {
    if (WK) return WK; WK = [];
    try {
      var url = URL.createObjectURL(new Blob(['self.window=self;self.genteCel=' + CEL + ';(' + ACH.humanos3d.src + ')();(' + GENTE + ')();'], { type: 'text/javascript' })), n = Math.max(1, Math.min(CEL ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1));
      for (var i = 0; i < n; i++) { var w = new Worker(url); w.job = null; w.onmessage = got; w.onerror = function () { WK = []; JOB = []; }; WK.push(w); }
    } catch (e) { WK = []; }
    ST.worker = WK.length; return WK;
  }
  function ask(r, ks, pr) { JOB.push({ id: nid++, r: r, ks: ks, pr: pr }); pump(); }
  function pump() {
    var w = workers(), i, j, b; if (!w.length) { JOB = []; return; }
    for (i = 0; i < w.length && JOB.length; i++) if (!w[i].job) {
      for (b = 0, j = 1; j < JOB.length; j++) if (JOB[j].pr > JOB[b].pr) b = j;
      var J = JOB.splice(b, 1)[0]; w[i].job = J; try { w[i].postMessage({ id: J.id, L: J.r.L, ks: J.ks }); } catch (e) { w[i].job = null; ST.fails++; }
    }
  }
  function got(e) {
    var q = e.data, J = this.job; if (!J || J.id !== q.id) return; var r = J.r;
    if (q.err) { ST.fails++; console.warn('[ACHORADO] gente3d', q.err); }
    else {
      ST.verts += q.r.n; var m = meshOf(q.r);
      if (q.k === 2) r.far = m;
      else if (q.k === 1) { m.lods = [null, m, r.far]; m.req = r; r.out = { mesh: m, rig: rigOf(q.r.d), gen: 1 }; ST.built++; }
      else if (q.k === 0 && r.out) { r.out.mesh.lods[0] = m; ST.near++; }
    }
    if (q.end) { ST.ms += q.ms || 0; this.job = null; pump(); }
  }
  var lowPr = false;
  // la persona de este look; null mientras se esculpe (o si no se puede: se queda la de humanos3d.js, también sin Worker)
  function get(L, key) {
    if (!P.on || !ACH.humanos3d || !ACH.humanos3d.src) return null;
    var r = REQ[key]; if (!r) { r = REQ[key] = { L: L, out: null }; ask(r, [2, 1], lowPr ? 0 : 5); }
    else if (!r.out && !lowPr && !r.up) { r.up = 1; for (var i = 0; i < JOB.length; i++) if (JOB[i].r === r) JOB[i].pr = 5; }
    return r.out;
  }
  function lod(m, dist) {
    if (!m.lods) return m; if (dist >= P.mid) return m.lods[2] || m; if (dist >= P.near) return m;
    if (!m.lods[0]) { if (!m.req.near) { m.req.near = 1; ask(m.req, [0], 8); } return m; }
    return m.lods[0];
  }
  function warm(fn) { lowPr = true; try { fn(); } finally { lowPr = false; } }
  function pending() { var n = JOB.length, i; for (i = 0; i < (WK || []).length; i++) if (WK[i].job) n++; return n; }
  // cualquier otra cosa esculpida con el mismo método (las manos de agreste.js): campo, caja, celda, attr → malla
  function sculpt(f, B, h, attr, slack) { var O = new Out(); AOF = null; NP = 2; AOK = 26; net(O, f, B, h, attr, slack); AOK = 1; return { v: new Float32Array(O.v), n: O.n, idx: O.n < 65536 ? new Uint16Array(O.i) : new Uint32Array(O.i), ni: O.i.length, gen: 1, skin2: true, min: B.slice(0, 3), max: B.slice(3) }; }
  ACH.gente3d = { P: P, sculpt: sculpt, f: { mn: mn, mx: mx, ell: ell, cap: cap, ns: ns, ss: ss }, get: get, make: make, lod: lod, warm: warm, pending: pending, stats: function () { var o = {}; for (var k in ST) o[k] = ST[k]; o.pending = pending(); return o; } };
})();
